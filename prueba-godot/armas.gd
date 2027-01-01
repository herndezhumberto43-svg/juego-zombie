class_name Armas extends RefCounted
# Reglas de las armas y de lo que se carga: los mismos números que el juego original.
# dano, cd segundos entre tiros, abre [apuntando, sin apuntar], gasta = desgaste por uso
const W := {
	"pistol": {"n": "Pistola", "m": "pistola", "cargador": 12, "bala": "pistol", "dano": [30.0, 38.0], "cd": .26, "abre": [.007, .03], "perdigones": 1, "alcance": 110.0, "ruido": 55.0, "patada": .04, "recarga": 1.3, "son": "pistol", "balas": "balas de pistola", "gasta": .2},
	"revolver": {"n": "Revólver", "m": "revolver", "cargador": 6, "bala": "pistol", "dano": [55.0, 68.0], "cd": .5, "abre": [.005, .026], "perdigones": 1, "alcance": 120.0, "ruido": 65.0, "patada": .09, "recarga": 2.2, "son": "pistol", "balas": "balas de pistola", "gasta": .3},
	"rifle": {"n": "Rifle", "m": "ak", "cargador": 24, "bala": "rifle", "dano": [30.0, 40.0], "cd": .12, "abre": [.006, .025], "perdigones": 1, "alcance": 160.0, "ruido": 70.0, "patada": .05, "recarga": 1.9, "son": "rifle", "balas": "balas de rifle", "gasta": .12},
	"sniper": {"n": "Francotirador", "m": "franco", "cargador": 5, "bala": "rifle", "dano": [95.0, 120.0], "cd": 1.25, "abre": [.0008, .04], "perdigones": 1, "alcance": 260.0, "ruido": 95.0, "patada": .16, "recarga": 2.6, "son": "rifle", "balas": "balas de rifle", "gasta": .35, "mira": true},
	"shotgun": {"n": "Escopeta", "m": "escopeta", "cargador": 6, "bala": "shells", "dano": [13.0, 19.0], "cd": .85, "abre": [.045, .065], "perdigones": 8, "alcance": 38.0, "ruido": 90.0, "patada": .13, "recarga": 2.6, "son": "shotgun", "balas": "cartuchos", "gasta": .5},
	"crossbow": {"n": "Ballesta", "m": "ballesta", "cargador": 1, "bala": "bolts", "dano": [85.0, 100.0], "cd": .9, "abre": [.003, .015], "perdigones": 1, "alcance": 90.0, "ruido": 6.0, "patada": .03, "recarga": 1.5, "son": "crossbow", "balas": "flechas", "gasta": .25, "calla": true},
	"bow": {"n": "Arco", "m": "arco", "cargador": 1, "bala": "bolts", "dano": [60.0, 75.0], "cd": .6, "abre": [.004, .02], "perdigones": 1, "alcance": 70.0, "ruido": 3.0, "patada": .02, "recarga": .8, "son": "crossbow", "balas": "flechas", "gasta": .2, "calla": true},
	"machete": {"n": "Machete", "m": "machete", "golpe": true, "dano": [55.0, 70.0], "cd": .62, "gasta": .8},
	"axe": {"n": "Hacha", "m": "hacha", "golpe": true, "dano": [65.0, 82.0], "cd": .78, "gasta": .6},
	"bat": {"n": "Bate", "m": "bate", "golpe": true, "dano": [42.0, 55.0], "cd": .45, "gasta": 1.0},
	"mano": {"n": "Manos libres", "m": "", "golpe": true, "dano": [18.0, 26.0], "cd": .5, "gasta": 0.0}}
const ORDEN := ["pistol", "revolver", "rifle", "sniper", "shotgun", "crossbow", "bow", "machete", "axe", "bat"]
const CUPO := {"larga": 2, "corta": 1, "golpe": 1}
const COSAS := {"can": "Lata de comida", "cooked": "Carne asada", "water": "Botella de agua", "med": "Botiquín", "kit": "Kit de reparación", "meat": "Carne cruda", "metal": "Metal", "cobre": "Cobre", "tornillos": "Tornillos", "cinta": "Cinta", "alambre": "Alambre", "bateria": "Batería", "electro": "Electrónica", "gasolina": "Gasolina", "herram": "Herramientas", "tela": "Tela", "piel": "Piel"}
const PESO := {"cobre": .5, "tornillos": .1, "cinta": .5, "alambre": .5, "bateria": .5, "electro": .5, "gasolina": 2.0, "tela": .5}
const BALAS := {"pistol": "de pistola", "rifle": "de rifle", "shells": "cartuchos", "bolts": "flechas"}
const USA := {"can": "Comer", "cooked": "Comer", "water": "Beber", "med": "Curarme"}
static func clase(k: String) -> String: return "corta" if k == "pistol" or k == "revolver" else ("golpe" if W[k].has("golpe") else "larga")
static func golpea(k: String) -> bool: return W[k].has("golpe")
static func peso(k: String) -> float: return PESO.get(k, 1.0)
# flechas y balas de francotirador rinden menos por caja
static func balas(k: String, n: int) -> int: return maxi(1, roundi(n / 4.0)) if W[k].bala == "bolts" else (maxi(1, roundi(n / 3.0)) if k == "sniper" else n)
