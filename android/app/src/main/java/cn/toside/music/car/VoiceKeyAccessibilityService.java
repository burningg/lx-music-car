package cn.toside.music.car;

import android.accessibilityservice.AccessibilityService;
import android.content.Intent;
import android.view.KeyEvent;
import android.view.accessibility.AccessibilityEvent;

import cn.toside.music.car.utils.VoiceKeyHandler;
import cn.toside.music.car.utils.VoiceKeyModule;

/**
 * BYD's window manager hands the steering-wheel voice key to its own assistant before any app window
 * sees it, so MainActivity.dispatchKeyEvent is too late to stop it. A key-filtering accessibility
 * service runs earlier, in the input filter, and may keep the key. It keeps the voice key only while a
 * page has opted in through VoiceKeyModule (the visible search page); every other key, and the voice
 * key at any other time, passes on unchanged so the car's assistant still works.
 */
public class VoiceKeyAccessibilityService extends AccessibilityService {
  @Override
  protected void onServiceConnected() {
    super.onServiceConnected();
    VoiceKeyServiceRestore.onConnected(this);
  }
  @Override
  public boolean onUnbind(Intent intent) {
    VoiceKeyServiceRestore.onUnbound(this);
    return super.onUnbind(intent);
  }
  @Override
  protected boolean onKeyEvent(KeyEvent event) {
    if (!VoiceKeyHandler.isVoiceKey(event.getKeyCode())) return false;
    return VoiceKeyModule.dispatchFromInputFilter(event);
  }

  @Override public void onAccessibilityEvent(AccessibilityEvent event) {}
  @Override public void onInterrupt() {}
}
