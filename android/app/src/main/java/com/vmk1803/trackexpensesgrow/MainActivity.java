package com.vmk1803.trackexpensesgrow;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }

    @Override
    protected void load() {
        super.load();
        // Android draws this scroll bar over the page, so the website's CSS can't hide it.
        bridge.getWebView().setVerticalScrollBarEnabled(false);
    }
}
