package cl.duoc.agendadental;

import com.getcapacitor.BridgeActivity;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;

public class MainActivity extends BridgeActivity {
    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            // La interfaz es clara; restaura el contraste al volver de la cámara.
            WindowInsetsControllerCompat barras = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
            barras.setAppearanceLightStatusBars(true);
            barras.setAppearanceLightNavigationBars(true);
        }
    }
}
