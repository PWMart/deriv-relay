import os
import asyncio
import websockets
from http import HTTPStatus

PORT = int(os.environ.get("PORT", 3000))

def responder_http(connection, request):
    if request.headers.get("Upgrade", "").lower() != "websocket":
        return connection.respond(HTTPStatus.OK, "Deriv Relay US Online\n")
    return None

async def relay(client_ws):
    path = getattr(getattr(client_ws, "request", None), "path", "") or "/websockets/v3?app_id=1089"
    host = ".".join(["ws", "derivws", "com"])
    orig = "https://" + ".".join(["app", "deriv", "com"])
    destino = f"wss://{host}{path}"
    try:
        async with websockets.connect(destino, origin=orig, additional_headers={"User-Agent": "Mozilla/5.0"}) as deriv_ws:
            async def c2d():
                async for msg in client_ws:
                    await deriv_ws.send(msg)
            async def d2c():
                async for msg in deriv_ws:
                    await client_ws.send(msg)
            await asyncio.gather(c2d(), d2c())
    except Exception as e:
        print("Erro relay:", e)

async def main():
    async with websockets.serve(relay, "0.0.0.0", PORT, process_request=responder_http):
        print(f"Deriv Relay US rodando na porta {PORT}")
        await asyncio.Future()

if __name__ == "__main__":
    asyncio.run(main())
