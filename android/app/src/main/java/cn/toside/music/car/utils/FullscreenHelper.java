package cn.toside.music.car.utils;

import android.app.Activity;
import android.content.Context;
import android.os.Build;
import android.view.Window;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

/**
 * 全屏模式（参考 DiPlay 的 applyFullscreenMode）：
 * - 隐藏系统状态栏和导航栏，从屏幕边缘滑动可临时呼出，不影响车机系统操作
 * - 分屏/多窗口下不隐藏，避免与车机分屏冲突
 * - 未开启全屏时完全不触碰系统栏，保持车机默认行为
 * 开关由原生端持久化，启动时无需等待 JS 加载即可生效。
 */
public final class FullscreenHelper {
  private static final String PREFS = "lx_window";
  private static final String KEY_FULLSCREEN = "fullscreen";

  /** 是否由本类隐藏过系统栏，用于关闭全屏时只恢复自己改过的状态 */
  private static boolean applied = false;

  private FullscreenHelper() {}

  public static boolean isEnabled(Context context) {
    return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(KEY_FULLSCREEN, false);
  }

  public static void setEnabled(Context context, boolean enabled) {
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putBoolean(KEY_FULLSCREEN, enabled).apply();
  }

  public static void apply(Activity activity) {
    if (activity == null || activity.isFinishing()) return;
    Window window = activity.getWindow();
    if (window == null) return;
    boolean multiWindow = Build.VERSION.SDK_INT >= Build.VERSION_CODES.N && activity.isInMultiWindowMode();
    WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, window.getDecorView());

    if (isEnabled(activity) && !multiWindow) {
      controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
      controller.hide(WindowInsetsCompat.Type.systemBars());
      applied = true;
    } else if (applied) {
      controller.show(WindowInsetsCompat.Type.systemBars());
      applied = false;
    }
  }
}
