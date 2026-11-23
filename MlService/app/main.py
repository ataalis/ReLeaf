"""Fotoğraf analizi servisinin giriş noktası. Model sonraki adımda bağlanır."""


def health() -> dict:
    return {"status": "ok", "model": "not-loaded"}
