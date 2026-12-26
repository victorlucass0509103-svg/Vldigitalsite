// Endereços deste computador na rede, para abrir o editor no celular.
import os from 'node:os';

const VIRTUAL = /vethernet|virtual|vmware|vmnet|wsl|hyper-?v|docker|^br-|^veth|tailscale|zerotier|wireguard|vpn|^u?tun|^tap/i;
const daCasa = (ip: string) => (ip.startsWith('192.168.') ? 0 : ip.startsWith('10.') ? 1 : /^172\.(1[6-9]|2\d|3[01])\./.test(ip) ? 2 : 3);
/** O primeiro é o mais provável de funcionar. Placas virtuais (WSL, VirtualBox, VPN) vão para o fim; 169.254 é placa sem conexão. */
export function enderecosDaRede(placas = os.networkInterfaces()): string[] {
  return Object.entries(placas).flatMap(([nome, l]) => (l ?? []).filter((i) => i.family === 'IPv4' && !i.internal && !i.address.startsWith('169.254.')).map((i) => ({ ip: i.address, peso: (VIRTUAL.test(nome) ? 10 : 0) + daCasa(i.address) }))).sort((a, b) => a.peso - b.peso).map((x) => x.ip);
}
