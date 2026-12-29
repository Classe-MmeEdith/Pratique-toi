package net.classemadameedith.pratiquetoi;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.core.content.FileProvider;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLDecoder;

public class MainActivity extends BridgeActivity {
    /* Mise à jour de l'application : le site vérifie les nouvelles versions toutes les ~6 minutes
       (commun/application.js pour les élèves, admin/applications.js pour l'enseignante) et affiche
       « Installer la mise à jour ». Ce bouton mène au fichier .apk de la release GitHub : on le
       télécharge ici, puis on ouvre l'installateur d'Android (même clé de signature = mise à jour
       qui garde les données de l'application). */
    private volatile boolean majEnCours = false;
    private File apkPret = null;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(VoixPlugin.class); // lecture à voix haute (avant super.onCreate : la page se charge ensuite)
        super.onCreate(savedInstanceState);
        WebView vue = getBridge().getWebView();
        // La WebView ne sait pas afficher les PDF ni télécharger : on confie ces fichiers au navigateur du téléphone.
        vue.setDownloadListener((url, userAgent, contentDisposition, mimetype, contentLength) -> {
            if (estApkDeRelease(url + " " + contentDisposition)) { telecharger(url); return; }
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
            } catch (Exception ignored) {
            }
        });
        // Les liens vers les fichiers de release ne quittent pas l'application : on les télécharge.
        getBridge().setWebViewClient(new BridgeWebViewClient(getBridge()) {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (estApkDeRelease(url)) { telecharger(url); return true; }
                return super.shouldOverrideUrlLoading(view, request);
            }
        });
    }

    @Override
    public void onResume() {
        super.onResume();
        // Retour des réglages « Installer des applis inconnues » : reprendre l'installation.
        if (apkPret != null && peutInstaller()) { File f = apkPret; apkPret = null; installer(f); }
    }

    private static boolean estApkDeRelease(String texte) {
        String t;
        try { t = URLDecoder.decode(texte, "UTF-8"); } catch (Exception e) { t = texte; }
        if (!t.toLowerCase().contains(".apk")) return false;
        return t.contains("github.com/Classe-MmeEdith/Pratique-toi/releases/download/") || t.contains("githubusercontent.com/");
    }

    private void message(String texte) {
        runOnUiThread(() -> Toast.makeText(this, texte, Toast.LENGTH_LONG).show());
    }

    private void telecharger(String adresse) {
        if (majEnCours) { message("La mise à jour est déjà en cours de téléchargement…"); return; }
        majEnCours = true;
        message("Téléchargement de la mise à jour…");
        new Thread(() -> {
            File dossier = new File(getCacheDir(), "maj");
            File fichier = new File(dossier, "mise-a-jour.apk");
            HttpURLConnection c = null;
            try {
                dossier.mkdirs();
                URL url = new URL(adresse);
                // Suivre les redirections (github.com → serveur des fichiers), en HTTPS seulement.
                for (int i = 0; i < 6; i++) {
                    c = (HttpURLConnection) url.openConnection();
                    c.setInstanceFollowRedirects(false);
                    c.setConnectTimeout(20000);
                    c.setReadTimeout(60000);
                    int code = c.getResponseCode();
                    if (code >= 300 && code < 400) {
                        URL suivante = new URL(url, c.getHeaderField("Location"));
                        c.disconnect();
                        if (!"https".equals(suivante.getProtocol())) throw new Exception("redirection refusée");
                        url = suivante;
                        continue;
                    }
                    if (code != 200) throw new Exception("HTTP " + code);
                    break;
                }
                try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(fichier)) {
                    byte[] tampon = new byte[64 * 1024];
                    int n;
                    while ((n = in.read(tampon)) > 0) out.write(tampon, 0, n);
                }
                runOnUiThread(() -> installer(fichier));
            } catch (Exception e) {
                message("Le téléchargement de la mise à jour a échoué. Vérifie la connexion, puis réessaie.");
            } finally {
                if (c != null) c.disconnect();
                majEnCours = false;
            }
        }).start();
    }

    private boolean peutInstaller() {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.O || getPackageManager().canRequestPackageInstalls();
    }

    private void installer(File fichier) {
        if (!peutInstaller()) {
            // Première fois : Android demande d'autoriser cette application à installer des mises à jour.
            apkPret = fichier;
            message("Autorise « Installer des applis inconnues », puis reviens : l'installation reprendra.");
            try {
                startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
            } catch (Exception ignored) {
            }
            return;
        }
        try {
            Uri uri = FileProvider.getUriForFile(this, getPackageName() + ".fileprovider", fichier);
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(uri, "application/vnd.android.package-archive");
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (Exception e) {
            message("Impossible d'ouvrir l'installateur de la mise à jour.");
        }
    }
}
