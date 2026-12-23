using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Windows.Forms;

// A loopback-only, read-only host for the embedded, self-contained game.
internal static class Studio
{
    static int lastActivity;
    static string authority, numericAuthority;
    static readonly byte[] page = ReadPage();

    static byte[] ReadPage()
    {
        using (Stream file = Assembly.GetExecutingAssembly().GetManifestResourceStream("game"))
        using (MemoryStream memory = new MemoryStream())
        {
            file.CopyTo(memory);
            return memory.ToArray();
        }
    }

    static void Respond(NetworkStream stream, string code, byte[] bytes, string location = null)
    {
        string headers = "HTTP/1.1 " + code + "\r\nContent-Type: text/html; charset=utf-8\r\n" +
            "Content-Length: " + (bytes == null ? 0 : bytes.Length) +
            "\r\nCache-Control: no-store\r\nReferrer-Policy: strict-origin-when-cross-origin\r\n" +
            "X-Content-Type-Options: nosniff\r\nX-Frame-Options: DENY\r\n" +
            (location == null ? "" : "Location: " + location + "\r\n") + "Connection: close\r\n\r\n";
        byte[] body = Encoding.ASCII.GetBytes(headers);
        stream.Write(body, 0, body.Length);
        if (bytes != null) stream.Write(bytes, 0, bytes.Length);
    }

    static void Serve(object state)
    {
        try
        {
            using (TcpClient client = (TcpClient) state)
            {
                client.ReceiveTimeout = 4000;
                client.SendTimeout = 22000;
                using (NetworkStream stream = client.GetStream())
                {
                    byte[] head = new byte[16384];
                    int count = 0;
                    string text = "";
                    while (count < head.Length)
                    {
                        int n = stream.Read(head, count, head.Length - count);
                        if (n == 0) return;
                        count += n;
                        text = Encoding.ASCII.GetString(head, 0, count);
                        if (text.Contains("\r\n\r\n")) break;
                    }
                    if (!text.Contains("\r\n\r\n")) return;
                    string[] lines = text.Split(new[] { "\r\n" }, StringSplitOptions.None);
                    string host = null;
                    foreach (string line in lines)
                    {
                        if (line.Length == 0) break;
                        if (line.StartsWith("Host:", StringComparison.OrdinalIgnoreCase))
                            host = line.Substring(5).Trim();
                    }
                    string[] request = lines[0].Split(' ');
                    if ((host != authority && host != numericAuthority) || request.Length != 3 || request[0] != "GET")
                    {
                        Respond(stream, "403 Forbidden", null);
                        return;
                    }
                    var path = request[1].Split('?')[0];
                    if (path == "/" && host == numericAuthority)
                    {
                        // Some music videos reject an IP address as the embedding site.
                        Respond(stream, "307 Temporary Redirect", null, "http://" + authority + "/?studio=1");
                    }
                    else if (path == "/" || path == "/ping")
                    {
                        Interlocked.Exchange(ref lastActivity, Environment.TickCount);
                        if (path == "/") Respond(stream, "200 OK", page);
                        else Respond(stream, "204 No Content", null);
                    }
                    else if (path == "/favicon.ico") Respond(stream, "204 No Content", null);
                    else Respond(stream, "404 Not Found", null);
                }
            }
        }
        catch (IOException) { }
        catch (SocketException) { }
        catch (ObjectDisposedException) { }
    }

    [STAThread]
    static void Main(string[] args)
    {
        bool test = Array.IndexOf(args, "--test") >= 0;
        TcpListener listener = new TcpListener(IPAddress.Loopback, 48672);
        try
        {
            try { listener.Start(); }
            catch (SocketException)
            {
                listener.Stop();
                listener = new TcpListener(IPAddress.Loopback, 0);
                listener.Start();
            }
            numericAuthority = listener.LocalEndpoint.ToString();
            authority = "localhost:" + ((IPEndPoint)listener.LocalEndpoint).Port;
            lastActivity = Environment.TickCount;
            if (!test)
                Process.Start(new ProcessStartInfo("http://" + authority + "/?studio=1") { UseShellExecute = true });
            while (unchecked((uint)(Environment.TickCount - Volatile.Read(ref lastActivity))) < (test ? 90000u : 150000u))
            {
                if (listener.Pending())
                    ThreadPool.QueueUserWorkItem(Serve, listener.AcceptTcpClient());
                else Thread.Sleep(40);
            }
        }
        catch (Exception problem)
        {
            if (!test) MessageBox.Show(problem.Message, "Cypher Studio", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
        finally { listener.Stop(); }
    }
}
