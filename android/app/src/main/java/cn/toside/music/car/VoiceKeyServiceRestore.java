package cn.toside.music.car;

import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.provider.Settings;
import android.util.Log;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.regex.Pattern;

import cn.toside.music.car.adb.AdbKey;
import cn.toside.music.car.adb.LocalAdb;

/**
 * Android takes an accessibility service off the allowed list when its app is force-stopped, which
 * BYD's system does when the app is closed. Once the driver has turned the voice key service on, the
 * app puts it back through the car's own adbd (key allowed once, from the settings page) a few seconds
 * after it comes to the front, so the switch does not have to be turned on again after every restart.
 * Turning the service off in the system settings while the app runs is respected and stops the restore.
 */
public final class VoiceKeyServiceRestore {
  private static final String TAG = "VoiceKeyRestore";
  private static final String PREFS = "voice_key_service";
  private static final String KEY_WANTED = "wanted";
  private static final long GRACE_MS = 4_000;
  private static final long RETRY_MS = 10_000;
  private static final int ATTEMPTS = 6;
  private static final String EXIT_MARK = "LX_VOICE_KEY_EXIT";
  private static final Pattern COMPONENT = Pattern.compile("[A-Za-z0-9_.]+/[A-Za-z0-9_.$]+");

  private static volatile boolean bound;
  private static final AtomicBoolean restoring = new AtomicBoolean(false);
  private static final Object settingsLock = new Object();

  private VoiceKeyServiceRestore() {}

  static void onConnected(Context context) {
    bound = true;
    prefs(context).edit().putBoolean(KEY_WANTED, true).apply();
  }

  static void onUnbound(Context context) {
    bound = false;
    // The process is still alive, so this is not a force-stop: the driver (or another app) turned it off.
    if (!allowedInSettings(context)) prefs(context).edit().putBoolean(KEY_WANTED, false).apply();
  }

  public static boolean isBound() {
    return bound;
  }

  private static boolean isWanted(Context context) {
    return prefs(context).getBoolean(KEY_WANTED, false);
  }

  public static boolean allowedInSettings(Context context) {
    String list = Settings.Secure.getString(context.getContentResolver(), Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
    if (list == null) return false;
    for (String item : list.split(":")) if (isOurs(context, item)) return true;
    return false;
  }

  /** Called when the app comes to the front; does nothing unless the service is wanted and not running. */
  public static void restoreIfNeeded(Context context) {
    Context app = context.getApplicationContext();
    if (!needsRestore(app) || !restoring.compareAndSet(false, true)) return;
    new Thread(() -> {
      try {
        for (int attempt = 1; attempt <= ATTEMPTS; attempt++) {
          Thread.sleep(attempt == 1 ? GRACE_MS : RETRY_MS);
          if (!needsRestore(app)) return;
          LocalAdb.Access access = enableOverAdb(app, false);
          Log.i(TAG, "restore attempt=" + attempt + " adb=" + access + " bound=" + bound);
          // Without an allowed key, asking again later cannot help; the settings page must ask the driver.
          if (access == LocalAdb.Access.NOT_APPROVED || access == LocalAdb.Access.UNSUPPORTED) return;
        }
      } catch (InterruptedException e) {
        Thread.currentThread().interrupt();
      } catch (Exception e) {
        Log.w(TAG, "restore failed", e);
      } finally {
        restoring.set(false);
      }
    }, "lx-voice-key-restore").start();
  }

  /**
   * Adds the service to the allowed list over the car's adbd, keeping every other service. With
   * {@code mayAsk} the car may show its "Allow debugging?" dialog; use it only from a user action.
   * Blocks for up to a minute, so call it off the main thread.
   */
  public static LocalAdb.Access enableOverAdb(Context context, boolean mayAsk) {
    Context app = context.getApplicationContext();
    try (LocalAdb adb = new LocalAdb(AdbKey.load(app))) {
      LocalAdb.Access access = adb.connect(mayAsk);
      if (access != LocalAdb.Access.READY) return access;
      if (!mayAsk && !needsRestore(app)) return bound ? access : LocalAdb.Access.UNREACHABLE;
      boolean ok;
      synchronized (settingsLock) {
        ok = applyServiceSettings(app, adb);
      }
      if (!ok) return LocalAdb.Access.UNREACHABLE;
      prefs(app).edit().putBoolean(KEY_WANTED, true).apply();
      Log.i(TAG, "voice key service allowed over adb");
      return access;
    } catch (Exception e) {
      Log.w(TAG, "enable over adb failed", e);
      return LocalAdb.Access.UNREACHABLE;
    }
  }

  private static boolean applyServiceSettings(Context context, LocalAdb adb) throws InterruptedException {
    String current = checkedShell(adb, "settings get secure enabled_accessibility_services");
    if (current == null) return false;
    String ours = component(context);
    if (!COMPONENT.matcher(ours).matches()) return false;
    List<String> others = new ArrayList<>();
    boolean listed = false;
    if (!current.isEmpty() && !current.equals("null")) {
      for (String item : current.split(":")) {
        // Anything unexpected in the list means it is left alone rather than rewritten.
        if (!COMPONENT.matcher(item).matches()) return false;
        if (isOurs(context, item)) listed = true;
        else others.add(item);
      }
    }
    // Android does not bind a listed service again after its process died until its settings
    // observer has seen a list without it, so in that case the list goes out without it first.
    if (listed && !bound) {
      if (checkedShell(adb, "settings put secure enabled_accessibility_services '" + join(others) + "'") == null) return false;
      Thread.sleep(1_000);
    }
    others.add(ours);
    if (checkedShell(adb, "settings put secure enabled_accessibility_services '" + join(others) + "'") == null) return false;
    if (checkedShell(adb, "settings put secure accessibility_enabled 1") == null) return false;
    return allowedInSettings(context);
  }

  /** The shell's output, or null when the link failed or the command exited non-zero. */
  private static String checkedShell(LocalAdb adb, String command) {
    String output = adb.shell("( " + command + " ); printf '\\n" + EXIT_MARK + ":%s\\n' \"$?\"");
    if (output == null) return null;
    String marker = "\n" + EXIT_MARK + ":0";
    String text = "\n" + output.trim();
    if (!text.endsWith(marker)) return null;
    return text.substring(0, text.length() - marker.length()).trim();
  }

  private static boolean needsRestore(Context context) {
    return !bound && isWanted(context);
  }

  private static String join(List<String> items) {
    StringBuilder out = new StringBuilder();
    for (String item : items) {
      if (out.length() > 0) out.append(':');
      out.append(item);
    }
    return out.toString();
  }

  // The list may hold the short form (package/.Class) as well as the full one.
  private static boolean isOurs(Context context, String item) {
    ComponentName name = ComponentName.unflattenFromString(item);
    return name != null && name.equals(new ComponentName(context, VoiceKeyAccessibilityService.class));
  }

  private static String component(Context context) {
    return new ComponentName(context, VoiceKeyAccessibilityService.class).flattenToString();
  }

  private static SharedPreferences prefs(Context context) {
    return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
  }
}
