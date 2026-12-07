package cn.toside.music.car;

import android.content.res.Configuration;
import android.view.KeyEvent;

import com.facebook.react.ReactNativeHost;
import com.facebook.react.bridge.ReactContext;
import com.reactnativenavigation.NavigationActivity;

import cn.toside.music.car.utils.FullscreenHelper;
import cn.toside.music.car.utils.VoiceKeyHandler;
import cn.toside.music.car.utils.VoiceKeyModule;

public class MainActivity extends NavigationActivity {
  @Override
  public boolean dispatchKeyEvent(KeyEvent event) {
    if (VoiceKeyHandler.isVoiceKey(event.getKeyCode())) {
      ReactNativeHost host = ((MainApplication) getApplication()).getReactNativeHost();
      if (host.hasInstance()) {
        ReactContext context = host.getReactInstanceManager().getCurrentReactContext();
        if (context != null && context.hasActiveReactInstance()) {
          VoiceKeyModule voiceKeys = context.getNativeModule(VoiceKeyModule.class);
          if (voiceKeys != null && voiceKeys.dispatchKeyEvent(event)) return true;
        }
      }
    }
    return super.dispatchKeyEvent(event);
  }

  @Override
  protected void onResume() {
    super.onResume();
    // BYD force-stops closed apps, which takes the voice key service off the allowed list.
    VoiceKeyServiceRestore.restoreIfNeeded(this);
  }
  @Override
  public void onWindowFocusChanged(boolean hasFocus) {
    super.onWindowFocusChanged(hasFocus);
    // 弹窗关闭、从其他应用切回时系统栏可能被重新显示，拿回焦点后重新应用
    if (hasFocus) FullscreenHelper.apply(this);
  }

  @Override
  public void onMultiWindowModeChanged(boolean isInMultiWindowMode, Configuration newConfig) {
    super.onMultiWindowModeChanged(isInMultiWindowMode, newConfig);
    // 进入分屏时恢复系统栏，退出分屏时重新隐藏
    FullscreenHelper.apply(this);
  }
}
