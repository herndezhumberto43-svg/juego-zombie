# Prompts para crear personajes, vehículos y objetos realistas

Este documento te sirve para generar imágenes en otra IA (ChatGPT/DALL·E, Midjourney, Leonardo, Ideogram, Bing Image Creator, etc.) y luego convertirlas a 3D.

**Cómo usarlo**
- Copia el prompt **en inglés**: las IAs de imágenes entienden mejor el inglés. La explicación en español es para ti.
- Usa primero el **bloque base**, luego el prompt del personaje, en un solo mensaje.
- Pide **2 imágenes por personaje**: una de frente y otra de espaldas, con la misma ropa.
- Para convertir a 3D, sigue la sección final, «De imagen a 3D».

---

## 0. Bloque base (pégalo siempre al inicio)

### Personas

```
Full body character reference sheet, photorealistic, 8k, hyper-detailed skin pores and fabric texture,
standing in neutral A-pose (arms 45 degrees away from body, legs slightly apart), facing camera,
empty hands, no weapons, no props, plain light-gray seamless studio background, soft even lighting,
no harsh shadows, no motion blur, sharp focus head to toe, entire body visible including feet,
realistic proportions, 35mm lens, centered, single character only.
```

> **Por qué:** la pose en «A» con las manos vacías y el fondo liso es lo que necesitan Meshy, Tripo y Rodin para crear un modelo limpio que yo pueda animar (caminar, correr, disparar).

### Vehículos y objetos

```
Studio product photo, photorealistic, 8k, three-quarter front view, whole object visible,
plain light-gray seamless background, soft even lighting, no reflections of people,
no text, no logos, no brand names, sharp focus.
```

> **Importante:** nada de marcas reales (Ford, Toyota, Coca-Cola…). Esto evita problemas legales si algún día publicas el juego.

---

## 1. Personajes principales

### Mateo: tú, el protagonista
```
Latino man, 32 years old, short dark hair slightly messy, three-day stubble, tired but determined eyes,
small healed scar on left eyebrow, olive-green worn field jacket over dark gray hoodie,
dark blue cargo jeans with dirt stains, brown leather hiking boots, black tactical backpack straps,
fingerless gloves, survivor of a zombie apocalypse, realistic dirt and dust on clothes.
```
> Sobreviviente común: ropa práctica, sucia pero no destruida. **Tip:** si quieres que Mateo se parezca a ti, sube una foto tuya de frente a la IA y agrega «based on the face in the reference photo».

### Ana: médica, aliada y posible pareja
```
Latina woman, 29 years old, long dark brown hair tied in a low ponytail, natural face with light freckles,
calm intelligent expression, faded navy-blue medical scrubs under an open gray utility jacket,
red-cross armband on left arm, black sneakers, small medical pouch on belt, clothes slightly dirty.
```

### Lucía: hija o niña rescatada (familia)
```
Latina girl, 9 years old, shoulder-length curly dark hair, yellow raincoat over a striped shirt,
denim overalls, small pink backpack straps, worn sneakers, brave but shy expression, slightly dusty clothes.
```
> **Nota de diseño:** los niños nunca serán objetivos en el juego. Lucía es parte de la familia y de la zona segura.

### Tomás: adolescente, hermano de Lucía
```
Teenage boy, 15 years old, messy black hair, thin build, oversized red hoodie with hood down,
black joggers, white sneakers turned gray from dirt, bandage on right hand, nervous determined look.
```

### Raúl: exmilitar, el aliado fuerte
```
Man, 45 years old, shaved head, gray short beard, broad shoulders, weathered tanned skin,
faded desert-camouflage combat shirt with rolled sleeves, black plate-carrier vest without weapons,
olive cargo pants, black combat boots, dog tags, serious protective expression.
```

### Doña Carmen: abuela y líder de la zona segura
```
Elderly Latina woman, 68 years old, gray hair in a bun, reading glasses on a cord, kind but tough face,
long knitted brown cardigan over a floral blouse, dark long skirt, sturdy black shoes, apron with pockets.
```

---

## 2. Otros sobrevivientes (NPC)

| Nombre | Prompt (después del bloque base) |
|---|---|
| **Mecánico** | `Man, 50, gray mustache, dirty blue mechanic coveralls with grease stains, red rag in pocket, work boots.` |
| **Granjera** | `Woman, 40, sun-tanned, straw hat, plaid flannel shirt, denim overalls, rubber boots with mud.` |
| **Policía sobreviviente** | `Man, 35, generic dark-blue police uniform without real insignia or text, torn sleeve, tired face.` |
| **Estudiante** | `Young woman, 21, short dyed-blue hair, oversized university-style sweatshirt without text, ripped jeans.` |
| **Cocinero** | `Man, 38, heavyset, white chef jacket stained, black apron, bandana on head.` |
| **Cazador** | `Man, 55, white beard, orange-and-brown hunting jacket, beanie, leather gloves, hiking boots.` |

## 3. Saqueadores (enemigos humanos)

```
Raider, man, 30s, intimidating, improvised armor made of car tire rubber and metal plates strapped with belts,
black balaclava pulled down to neck, war paint smeared on face, torn leather jacket, spiked shoulder pad,
camouflage pants, heavy boots, empty hands.
```
Variantes que puedes agregar al final:
- **Líder:** `long dark coat, red scarf, scar across face, confident cruel smile`
- **Mujer saqueadora:** `woman, shaved sides haircut, gas mask hanging from neck, hockey shin guards`
- **Explorador:** `ghillie-style shredded cloth poncho, binocular strap, goggles on forehead`

## 4. Zombies (infectados)

Bloque base para **todos** los zombies (agrégalo después del bloque de personas):
```
Zombie apocalypse infected, realistic horror film makeup, pale gray-green mottled skin, visible dark veins,
cloudy white eyes, dried blood around mouth, torn dirty clothing, realistic not cartoon, not gory beyond PG-13.
```

| Tipo | Qué hace en el juego | Prompt extra |
|---|---|---|
| **Lento (común)** | Camina en grupos | `Man, 40s, torn office shirt and loose tie, missing one shoe, slouched posture.` |
| **Corredor** | Rápido, frágil | `Young thin woman, 20s, torn running clothes, wild hair, aggressive lunging expression.` |
| **Soldado caído** | Resiste balas (casco y chaleco) | `Soldier, damaged helmet, torn camouflage uniform, empty ballistic vest, no weapon.` |
| **Quemado** | Sale de incendios | `Charred blackened skin with cracks, melted remains of clothing, smoke-stained.` |
| **Hinchado / tanque** | Lento y muy fuerte | `Very large bloated body, stretched skin with dark bruises, torn construction worker vest.` |
| **Hospital** | Zona del hospital | `Patient in torn hospital gown, IV tape on arm, bare feet.` |
| **Granjero** | Zona de granjas | `Farmer in torn overalls and straw hat, mud up to the knees.` |
| **Gritón** | Atrae a otros | `Thin, mouth stretched wide open screaming, neck veins bulging, torn hoodie.` |

> **Tip:** no necesitas hacer muchos zombies diferentes. Con 3 o 4 cuerpos base, yo cambio la ropa, el color, la sangre y el tamaño en el juego para que parezcan cientos distintos.

---

## 5. Vehículos (genéricos, sin marcas)

Agrega el bloque base de objetos y luego uno de estos. Pide versión **limpia** y versión **abandonada**.

| Vehículo | Prompt |
|---|---|
| **Sedán** | `Generic modern 4-door sedan, silver paint, no badges, realistic tires and glass.` |
| **Pickup** | `Generic full-size pickup truck, dark red, steel bed with toolbox, no badges.` |
| **SUV** | `Generic large SUV, black, roof rails, tinted windows, no badges.` |
| **Patrulla** | `Generic police car, black and white paint, light bar on roof, no text, no real insignia.` |
| **Ambulancia** | `Generic box ambulance van, white with red stripe, emergency lights, no text.` |
| **Camión militar** | `Generic military cargo truck 6x6, olive drab, canvas-covered bed, no markings.` |
| **Autobús escolar / urbano** | `Generic city bus, white and blue, no text, no route number.` |
| **Motocicleta** | `Generic dual-sport motorcycle, black and orange, knobby tires, no badges.` |
| **Tractor** | `Generic farm tractor, green with yellow wheels, large rear tires, closed cabin, no badges.` |
| **Bicicleta** | `Mountain bicycle, matte gray, front suspension, no brand text.` |
| **Lancha** | `Small aluminum fishing boat with outboard motor, dented, no text.` |
| **Avioneta** | `Small single-engine propeller airplane, white with blue stripe, no registration text.` |

**Versión abandonada** (agrégala al final):
```
abandoned for months after zombie apocalypse, dust and dirt layer, rust spots, one flat tire,
cracked windshield, dried leaves on hood, dried blood smear on door.
```
**Versión quemada:**
```
completely burned car wreck, blackened charred metal, no paint, melted tires, broken glass, ash.
```

---

## 6. Animales

| Animal | Prompt |
|---|---|
| **Caballo** | `Realistic brown horse with black mane, full body side view, standing, saddle-free.` |
| **Vaca** | `Realistic black-and-white dairy cow, full body side view, standing in neutral pose.` |
| **Perro (compañero)** | `Realistic German shepherd mix dog, full body side view, standing, collar without tag text.` |
| **Gallina** | `Realistic brown hen, full body side view.` |
| **Venado** | `Realistic white-tailed deer, full body side view, standing alert.` |
| **Zorro** | `Realistic red fox, full body side view, standing.` |
| **Jabalí** | `Realistic wild boar, full body side view, standing.` |
| **Perro infectado** | `Infected zombie dog, patchy fur, exposed ribs, cloudy eyes, aggressive stance, PG-13.` |

> Para animales usa **vista lateral** en lugar de pose en A.

---

## 7. Armas y herramientas

Bloque base de objetos y además `isolated, side view, realistic metal and wear`:

- **Pistola:** `Generic semi-automatic pistol, black polymer frame, no brand engraving.`
- **Rifle:** `Generic semi-automatic rifle, black, scope, no brand engraving.`
- **Escopeta:** `Generic pump-action shotgun, wooden stock, worn.`
- **Arco:** `Modern compound bow, matte black, with three arrows.`
- **Machete:** `Machete with worn black handle, slightly rusty blade.`
- **Bate con clavos:** `Wooden baseball bat wrapped in barbed wire, worn, no text.`
- **Hacha:** `Wood-splitting axe, red head, worn wooden handle.`
- **Linterna, radio, botiquín:** `Rugged flashlight / handheld two-way radio / red first-aid kit, no text.`

## 8. Supermercado y recursos

- `Generic canned food, plain labels with simple illustrations, no real brands, slightly dented.`
- `Plastic water bottles 1 liter, generic blue label without text.`
- `Cereal boxes with invented colorful designs, no real brand, no readable text.`
- `Shopping cart, metal, slightly rusty, one wheel bent.`
- `Supermarket shelf fully stocked with generic products, front view.`

## 9. Construcción y zona segura

- `Wooden barricade made of planks and nails, chain-link fence panel with barbed wire.`
- `Sandbag wall, waist high.`
- `Rain water collector barrel with gutter, blue plastic.`
- `Small vegetable garden bed with tomatoes and corn.`
- `Camping tent, olive green, with sleeping bag visible.`
- `Campfire with stone ring and cooking pot.`

## 10. Escenarios (para inspiración del mapa, no para 3D)

```
Photorealistic aerial view of a mid-size Latin American city 3 months after a zombie apocalypse,
abandoned cars on highways, smoke columns, overgrown parks, farms on the south, pine forest on the west,
river with bridge on the east, mountains on the north, golden hour, cinematic.
```

---

## De imagen a 3D (gratis o casi gratis)

| Herramienta | Gratis | Lo mejor para |
|---|---|---|
| **Meshy** (meshy.ai) | Créditos gratis al mes | Personajes, con **auto-rig** (esqueleto) incluido |
| **Tripo** (tripo3d.ai) | Créditos gratis | Objetos y vehículos, muy rápido |
| **Rodin / Hyper3D** | Pruebas gratis | La mejor calidad de cara y ropa |

**Ajustes recomendados**
1. Sube la imagen **de frente** y, si te deja, también la **de espaldas** (multi-view).
2. Calidad: **High** o **Ultra**. Polígonos: **10 000 – 30 000** para personas y **5 000 – 20 000** para vehículos, para que la tablet aguante.
3. Texturas **PBR** activadas, con 2K de resolución como máximo.
4. Personas: activa **Auto-Rig / Rigging**, tipo **Humanoid**.
5. Exporta en **GLB**.
6. Mándame el archivo `.glb`. Puedes subirlo al repositorio en `modelos/` o pasarlo como prefieras.

**Yo me encargo de:**
- reducir el modelo si pesa mucho
- ponerle animaciones: caminar, correr, apuntar, golpear, morir
- crear la versión zombie a partir de cualquier sobreviviente
- cambiarle la ropa y el color para hacer variantes

**Errores comunes que debes evitar**
- ❌ Personaje con arma en la mano: el 3D sale pegado y no se puede animar.
- ❌ Fondo con paisaje: el 3D sale con basura alrededor.
- ❌ Imagen cortada (sin pies): el modelo sale sin piernas.
- ❌ Estilo caricatura o anime: rompe el realismo. Usa siempre «photorealistic».
- ❌ Logos o marcas reales.
