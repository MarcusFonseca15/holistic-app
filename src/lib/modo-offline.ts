let _modoOffline = process.env.NEXT_PUBLIC_MODO_OFFLINE === "false";

export function setModoOffline(offline: boolean) {
  _modoOffline = offline;
}

export function estaOffline(): boolean {
  return _modoOffline;
}
