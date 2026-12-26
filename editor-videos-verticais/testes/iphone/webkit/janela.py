#!/usr/bin/python3.12
# janela sem barra, com o tamanho e a densidade de um iPhone, no motor WebKit
import os, gi
gi.require_version('Gtk','3.0'); gi.require_version('WebKit2','4.1')
from gi.repository import Gtk, WebKit2
L, A = int(os.environ.get('L', 390)), int(os.environ.get('A', 844))
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'
ctx = WebKit2.WebContext.new_ephemeral(); ctx.set_automation_allowed(True)
def criar(*_):
    s = WebKit2.Settings(); s.set_user_agent(UA); s.set_enable_media_stream(True)
    v = WebKit2.WebView(web_context=ctx, is_controlled_by_automation=True, settings=s)
    def escolher(_v, pedido):
        with open(os.environ['ESCOLHA']) as f: pedido.select_files([x for x in f.read().split('\n') if x])
        return True
    v.connect('run-file-chooser', escolher)
    w = Gtk.Window(); w.set_decorated(False); w.set_default_size(L, A); w.resize(L, A); w.add(v); w.show_all(); return v
def inicio(_c, sessao):
    i = WebKit2.ApplicationInfo(); i.set_name('janela-iphone'); i.set_version(1, 0, 0); sessao.set_application_info(i); sessao.connect('create-web-view', criar)
ctx.connect('automation-started', inicio)
Gtk.main()
