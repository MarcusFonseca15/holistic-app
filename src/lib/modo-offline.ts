console.log("[modo-offline] variável:", process.env.NEXT_PUBLIC_MODO_OFFLINE);
console.log(
  "[modo-offline] resultado:",
  process.env.NEXT_PUBLIC_MODO_OFFLINE === "true",
);

let _modoOffline = process.env.NEXT_PUBLIC_MODO_OFFLINE === "true";

export function setModoOffline(offline: boolean) {
  _modoOffline = offline;
}

export function estaOffline(): boolean {
  return _modoOffline;
}
