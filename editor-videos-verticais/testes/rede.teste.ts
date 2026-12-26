import { describe, expect, it } from 'vitest';
import { enderecosDaRede } from '../servidor/rede.ts';
const ip = (address: string, internal = false) => [{ address, internal, family: 'IPv4' }, { address: 'fe80::1', internal, family: 'IPv6' }] as never;
describe('endereço para abrir no celular', () => {
  it('a placa de verdade vem antes das redes virtuais, e as sem conexão ficam de fora', () => { const r = enderecosDaRede({ 'vEthernet (WSL)': ip('172.24.96.1'), 'VirtualBox Host-Only Network': ip('192.168.56.1'), 'Loopback Pseudo-Interface 1': ip('127.0.0.1', true), 'Ethernet 2': ip('169.254.10.7'), 'Wi-Fi': ip('192.168.0.15') }); expect(r[0]).toBe('192.168.0.15'); expect(r.slice(1).sort()).toEqual(['172.24.96.1', '192.168.56.1']); });
  it('entre duas placas de verdade, a rede de casa vem primeiro', () => { expect(enderecosDaRede({ Ethernet: ip('100.70.1.9'), 'Wi-Fi': ip('10.0.0.4'), 'Ethernet 3': ip('192.168.1.20') })).toEqual(['192.168.1.20', '10.0.0.4', '100.70.1.9']); });
  it('sem rede, não inventa endereço', () => expect(enderecosDaRede({ lo: ip('127.0.0.1', true) })).toEqual([]));
});
