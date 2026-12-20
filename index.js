const http = require("http");
const WebSocket = require("ws");

const PORT = process.env.PORT || 3000;
const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("Deriv Relay US Online");
});

const wss = new WebSocket.Server({ server });

wss.on("connection", (clientWs, req) => {
  const hostDeriv = ["ws", "derivws", "com"].join(".");
  const origDeriv = "https://" + ["app", "deriv", "com"].join(".");
  const targetUrl = "wss://" + hostDeriv + (req.url || "/websockets/v3?app_id=1089");

  const derivWs = new WebSocket(targetUrl, {
    headers: {
      Origin: origDeriv,
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0",
    },
  });

  const fila = [];
  clientWs.on("message", (msg) => {
    const txt = msg.toString();
    if (derivWs.readyState === WebSocket.OPEN) {
      derivWs.send(txt);
    } else if (derivWs.readyState === WebSocket.CONNECTING) {
      fila.push(txt);
    }
  });

  derivWs.on("open", () => {
    while (fila.length > 0) {
      derivWs.send(fila.shift());
    }
  });

  derivWs.on("message", (msg) => {
    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(msg.toString());
    }
  });

  clientWs.on("close", () => { try { derivWs.close(); } catch (e) {} });
  derivWs.on("close", () => { try { clientWs.close(); } catch (e) {} });
  derivWs.on("error", () => { try { clientWs.close(); } catch (e) {} });
  clientWs.on("error", () => { try { derivWs.close(); } catch (e) {} });
});

server.listen(PORT, () => console.log("Deriv Relay US rodando na porta", PORT));
