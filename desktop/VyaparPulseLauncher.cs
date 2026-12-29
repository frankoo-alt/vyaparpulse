using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Threading;
using System.Windows.Forms;

namespace VyaparPulseDesktop
{
    static class Program
    {
        private const int Port = 8010;
        private static string Url = "http://127.0.0.1:" + Port;

        private static bool IsServerReady()
        {
            try
            {
                HttpWebRequest req = (HttpWebRequest)WebRequest.Create(Url + "/api/health");
                req.Timeout = 1000;
                using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
                {
                    return resp.StatusCode == HttpStatusCode.OK;
                }
            }
            catch
            {
                return false;
            }
        }

        private static string FindBrowser()
        {
            string[] candidates = new string[]
            {
                @"C:\Program Files\Google\Chrome\Application\chrome.exe",
                @"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
                @"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
                @"C:\Program Files\Microsoft\Edge\Application\msedge.exe"
            };
            foreach (string path in candidates)
            {
                if (File.Exists(path)) return path;
            }
            return null;
        }

        [STAThread]
        static void Main()
        {
            string baseDir = AppDomain.CurrentDomain.BaseDirectory;
            string backendDir = Path.Combine(baseDir, "backend");
            string pyExe = Path.Combine(backendDir, @".venv\Scripts\python.exe");

            if (!File.Exists(pyExe))
            {
                MessageBox.Show(
                    "Python environment not found at:\n" + pyExe + "\n\nPlease run backend setup first.",
                    "VyaparPulse Desktop",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                return;
            }

            Process serverProc = null;
            bool startedByUs = false;

            if (!IsServerReady())
            {
                ProcessStartInfo psi = new ProcessStartInfo();
                psi.FileName = pyExe;
                psi.Arguments = "-m uvicorn app.main:app --host 127.0.0.1 --port " + Port;
                psi.WorkingDirectory = backendDir;
                psi.UseShellExecute = false;
                psi.CreateNoWindow = true;
                psi.WindowStyle = ProcessWindowStyle.Hidden;

                try
                {
                    serverProc = Process.Start(psi);
                    startedByUs = true;
                }
                catch (Exception ex)
                {
                    MessageBox.Show("Failed to start VyaparPulse backend:\n" + ex.Message, "VyaparPulse", MessageBoxButtons.OK, MessageBoxIcon.Error);
                    return;
                }

                // Wait up to 15 seconds for FastAPI to come online
                for (int i = 0; i < 30; i++)
                {
                    if (IsServerReady()) break;
                    Thread.Sleep(500);
                }
            }

            if (!IsServerReady())
            {
                MessageBox.Show("VyaparPulse server did not respond in time on " + Url, "VyaparPulse", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                if (startedByUs && serverProc != null && !serverProc.HasExited)
                {
                    try { serverProc.Kill(); } catch { }
                }
                return;
            }

            string browser = FindBrowser();
            if (browser != null)
            {
                // Launch isolated app profile so WaitForExit tracks this exact window cleanly!
                string profileDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "VyaparPulseApp");
                ProcessStartInfo bsi = new ProcessStartInfo();
                bsi.FileName = browser;
                bsi.Arguments = "--app=" + Url + " --window-size=1366,820 --user-data-dir=\"" + profileDir + "\" --no-first-run --disable-default-apps";
                bsi.UseShellExecute = false;
                try
                {
                    Process bp = Process.Start(bsi);
                    if (bp != null) bp.WaitForExit();
                }
                catch
                {
                    Process.Start(Url);
                    return;
                }
            }
            else
            {
                Process.Start(Url);
                return;
            }

            // Shut down background FastAPI server cleanly when the desktop window closes
            if (startedByUs && serverProc != null && !serverProc.HasExited)
            {
                try { serverProc.Kill(); } catch { }
            }
        }
    }
}
