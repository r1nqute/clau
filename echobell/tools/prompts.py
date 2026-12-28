#!/usr/bin/env python3
"""메아리 종의 그림 목록. python3 prompts.py [묶음...] > jobs.json"""
import json,sys
L=lambda i,m=1:{'name':str(i),'model':m,'clip':m,'is_version':True}
SHEET,ELIN,BG,ACT4=2971872,2948181,3010583,3526063
NEG="worst quality, low quality, blurry, jpeg artifacts, text, watermark, signature, realistic, 3d, logo, username"
J={}
def add(g,id,p,lora,n=2,w=1024,h=1024,neg=''):
    J.setdefault(g,[]).append(dict(id=id,prompt=p,neg=NEG+(', '+neg if neg else ''),model='Anima-Turbo-v1.1',steps=12,cfg=1.5,sampler='k_euler_a',karras=False,loras=[L(lora)] if lora else [],n=n,w=w,h=h))
# --- 움직이는 인물: 비율이 조금 긴 도트 그림체, 한 장에 여섯 동작 ---
SD="super deformed, 2.5 heads tall, big round head, short body, small hands and feet, "
H="1boy, chibi, "+SD+"young adventurer, teal short hair, big brown eyes, white scarf, "
BODY="full body, from side, facing left, pixel art, simple white background"
POSES="multiple views, sprite sheet, same character in six separate poses arranged in 3x2 grid with wide spacing, top row: standing idle, walking with left leg forward, walking with right leg forward, bottom row: raising weapon overhead, swinging weapon forward lunge, jumping in midair"
def hero(id,who,n=3,lo=((ELIN,1),),g='hero',p=POSES):
    add(g,id,H+who+", "+BODY+", "+p,None,n); J[g][-1]['loras']=[L(a,m) for a,m in lo]
def npc(id,who,n=2): add('npc',id,who+", chibi, "+SD+"standing, "+BODY,ELIN,n,768,768,'multiple views, 2girls, 2boys')
C=dict(novice="plain beige shirt, navy open coat, brown boots, holding short sword",
 knight="silver armor over long navy blue coat, gold trim, gold bell emblem belt, brown boots, holding big sword",
 archer="long emerald green coat, leather belt, brown boots, white feather, holding wooden longbow",
 mage="long violet robe coat with gold star embroidery, brown boots, holding star crystal staff",
 drum="long black coat with crimson trim, crimson sash, black boots, holding two short red drumstick blades",
 priest="long white coat with gold trim, light blue stole, brown boots, holding golden bell scepter")
for k,v in C.items(): hero('h_'+k,v)
npc('n_toby',"1boy, small child, orange fluffy short hair, freckles, green overalls, yellow shirt, holding notebook, sandals")
npc('n_odelia',"1girl, mature elegant lady, silver hair in bun, gold monocle, royal blue and gold long council robe, white gloves")
npc('n_berdan',"1boy, tall old man, grey beard, grey ponytail hair, long worn black coat, bronze bell on belt, scar, sad eyes",3)
npc('n_harin',"1girl, merchant, tan skin, long black braided hair, red desert turban, orange vest, baggy pants, gold earrings")
npc('n_ern',"1boy, scholar, pale blonde hair, round glasses, thick blue winter coat with white fur collar, holding book")
npc('n_rine',"1girl, young girl, long light green hair, glass flower hairpin, white dress with mint ribbon, straw basket")
npc('n_smith',"1girl, blacksmith, short red hair, goggles on head, leather apron, big hammer, gloves, cheerful")
npc('n_shop',"1boy, chubby old shopkeeper, white mustache, green apron, brown beret, cheerful")
npc('n_vill',"1girl, grandmother villager, grey hair bun, purple shawl, long skirt, gentle smile")
# --- 대화 초상 ---
def port(id,who): add('port',id,"pixel art, "+who+", upper body, portrait, looking at viewer, visual novel style bust, detailed shading, vibrant colors, clean outline, simple white background, masterpiece, best quality",ELIN,2,832,832,'full body, chibi')
port('p_hero',H+"young man, navy coat, gentle determined expression")
port('p_toby',"1boy, child, orange fluffy short hair, freckles, green overalls, yellow shirt, holding notebook, bright smile")
port('p_odelia',"1girl, mature woman, silver hair in bun, gold monocle, royal blue and gold council robe, stern dignified")
port('p_berdan',"1boy, old man, grey beard, grey ponytail hair, worn black coat, scar over eye, sorrowful eyes")
port('p_harin',"1girl, tan skin, long black braided hair, red turban, orange vest, gold earrings, confident grin")
port('p_ern',"1boy, pale blonde hair, round glasses, thick blue winter coat with white fur collar, holding book, shy")
port('p_rine',"1girl, young girl, long light green hair, glass flower hairpin, white dress with mint ribbon, curious gentle smile")
port('p_smith',"1girl, short red hair, goggles on head, leather apron, soot on cheek, big grin")
port('p_shop',"1boy, chubby old man, white mustache, green apron, brown beret, warm smile")
port('p_vill',"1girl, grandmother, grey hair bun, purple shawl, gentle smile")
# --- 몬스터 ---
def mob(id,p,g='mob',n=2): add(g,id,"pixel art, chibi, no humans, cute fantasy monster, solo, full body, side view, facing left, "+p+", 2d side-scrolling mmorpg monster sprite, bold dark outline, vibrant colors, soft shading, simple white background, masterpiece, best quality",ELIN,n,768,768,'human, multiple views, ground, shadow')
mob('m_clam',"cute hermit crab creature wearing a big pink scallop seashell as a hat, round eyes, tiny claws")
mob('m_kite',"living old torn paper kite monster, patched colorful diamond kite with a sleepy face, long ribbon tail, flying")
mob('m_rat',"chubby grey mouse carrying a small red and white lighthouse on its back, glowing lamp")
mob('m_squirrel',"squirrel made of translucent cyan crystal glass, huge faceted sparkling tail, holding glass acorn")
mob('m_moth',"moth with large round silver mirror wings reflecting light, fluffy white body, flying")
mob('m_mask',"floating haunted carnival mask, white and red festival mask with purple ghost flame trailing, mischievous smile")
mob('m_lizard',"golden desert lizard with body covered in gold coins, coin frill, curled tail")
mob('m_snowman',"wind-up clockwork snowman, brass gears in belly, winding key on its back, top hat")
mob('m_book',"frozen flying spell book monster, open pages as wings, icicle teeth, blue frost, one eye")
mob('m_guard',"living armor bell guard soldier, small round body shaped like a golden bell, blue plume helmet, holding halberd")
mob('m_bird',"white marble statue bird, cracked stone wings, gold veins, stern eyes")
mob('m_shade',"nameless shadow creature, black smoky blob body, two empty white eyes, grey mist dripping, melancholic")
mob('m_beast',"petrified stone wolf beast, cracked grey rock body, dim teal glow within cracks, moss")
# --- 보스 ---
def boss(id,p): add('boss',id,"pixel art, no humans, epic huge boss monster, solo, full body, "+p+", 2d side-scrolling mmorpg raid boss sprite, bold dark outline, highly detailed, dramatic shading, vibrant colors, simple white background, masterpiece, best quality",ELIN,3,1024,1024,'multiple views, ground, shadow')
boss('b_doll',"giant broken wooden bell-ringer puppet automaton, cracked bronze bell for a torso, big heavy wooden hammer arms hanging, one glowing orange eye, broken strings, gears spilling")
boss('b_deer',"majestic giant stag made of translucent aqua crystal glass, huge branching glass antlers with prismatic rainbow light, glowing, side view, facing left")
boss('b_mask',"giant floating swarm of a hundred festival masks fused into one huge face, big central golden laughing mask, many small red blue white masks around, purple ghost flame, silk cloth ribbons")
boss('b_clock',"gigantic clockwork golem giant, body is a snow covered clock tower, large glowing clock face on chest, brass gears, massive metal fists, steam, icicles")
boss('b_guard',"colossal angelic armored guardian fused with a gigantic golden bell, bell shaped lower body, white marble mask face, golden wings of blades, blue royal cloth, halo of small bells")
boss('b_heart',"gigantic petrified heart of the earth, dark stone anatomical heart with crystal veins, glowing red-pink cracks, huge black root tendrils, single sorrowful eye, floating")
# --- 배경 ---
def bg(id,p,n=2): add('bg',id,"no humans, scenery, cute 2d side-scrolling mmorpg game background art, hand-painted, clean cel shading, crisp edges, storybook fantasy, "+p+", layered depth, bright vibrant colors, intricate small details, masterpiece, best quality",None,n,1344,768,'border, frame, character, ui, letterbox')
bg('bg1_f',"seaside green meadow hills, wildflowers, calm turquoise ocean, floating sky islands far away, big fluffy cumulus clouds, pastel pink dawn sky")
bg('bg1_t',"cozy small fishing village on seaside hill, orange roof cottages, white lighthouse, tall stone bell tower, boats, dawn sky, fluffy clouds")
bg('bg1_b',"inside of ancient stone bell tower, huge cracked bronze bell hanging, wooden beams, light rays through windows, floating glowing dust")
bg('bg2_f',"magical glass forest, translucent crystal trees in aqua and mint, prismatic light beams, sparkling reflections, luminous glass flowers")
bg('bg2_t',"small village of round glasshouse cottages in crystal forest, glass lanterns, mint and aqua colors, sunbeams, rainbow")
bg('bg2_b',"moonlit crystal clearing, giant glass trees in a circle, mirror lake reflecting full moon, aurora, deep blue and violet")
bg('bg3_f',"desert sand dunes at night, huge full moon, starry purple sky, ancient sandstone arches, distant lantern lights, floating islands")
bg('bg3_t',"bustling desert night bazaar, colorful striped tents, hundreds of hanging lanterns, sandstone buildings, starry sky, warm orange glow")
bg('bg3_b',"abandoned theater stage in desert, red velvet curtains, walls covered with hundreds of masks, purple lantern light, eerie")
bg('bg4_f',"snow covered clock tower city, giant frozen gears, clock faces glowing gold, falling snow, pale blue sky, frozen floating islands")
bg('bg4_t',"cozy snowy town square with brass clock towers, warm lit windows, snow roofs, steam pipes, evening blue sky")
bg('bg4_b',"vast sealed archive hall, endless bookshelves covered in frost, giant clockwork mechanism wall, blue cold light, floating pages")
bg('bg5_f',"heavenly sky garden, white marble pillars, blue flowers, waterfalls falling into clouds, golden domes, bright blue sky")
bg('bg5_t',"majestic white and gold capital city in the sky, grand cathedral with colossal golden bell, banners, airships, sunny clouds")
bg('bg5_b',"top of the grand cathedral belfry, colossal golden bell, stained glass, stormy orange sunset sky, collapsing marble, debris in air")
bg('bg6_f',"desolate silent grey ruins, dead land covered with grey fog, broken columns, petrified trees, faint pale light, ash falling")
bg('bg6_t',"grey ruined camp on dead land beneath floating islands, crashed airship, small warm campfire light, grey fog")
bg('bg6_b',"colossal underground cavern of the earth heart, black crystal roots, glowing crimson veins on walls, pulsating light, abyss")
# --- 그림 이야기 ---
def cg(id,p,n=2): add('cg',id,p+", cinematic composition, dramatic lighting, clean cel shading, crisp edges, vibrant colors, intricate details, fantasy game event illustration, masterpiece, best quality",None,n,1344,768,'border, frame, ui, letterbox')
cg('cg_title',"fantasy key visual, 1boy from behind, teal hair, long white scarf fluttering in wind, standing on cliff edge, gazing at floating sky islands with giant golden bells, sea of clouds at dawn, sun rays, birds",3)
cg('cg_beach',"night beach, 1boy with teal hair lying unconscious on the sand, white scarf, waves, starry sky, cracked bell tower glowing on hill, glowing particles")
cg('cg_past',"1boy with teal hair and white scarf touching a giant cracked bronze bell with both hands, golden light bursting out, old man in black coat reaching out in the background, bell tower interior")
cg('cg_toby',"1boy, small child with orange hair sitting alone writing in notebook, seaside village, sunset, lonely, long shadow")
cg('cg_record',"ancient mural on wall, five bells and a giant heart of the earth, floating islands, 1boy with teal hair looking at it holding a lantern, dark frozen archive")
cg('cg_fall',"white and gold sky capital city tilting and falling through the clouds, debris, broken golden bell, red sunset, disaster, epic")
cg('cg_berdan',"old man with grey beard in black coat kneeling, young girl with long light green hair and white dress hugging him, tears, glowing crystal light, underground cavern")
cg('cg_heart',"giant glowing heart of the earth beating with golden light, five golden bells ringing around it, 1boy with teal hair and white scarf offering a glowing orb of memory, radiant")
cg('cg_land',"floating islands gently landing on green reborn land, flowers blooming, sunrise, rivers, rainbow, birds, hopeful, vast vista, no humans")
cg('cg_end',"1boy with teal hair and white scarf and small boy with orange hair laughing together on a flower hill, open notebook, sunny seaside, warm light")
# --- 바닥, 발판, 소품 ---
def tile(id,p): add('tile',id,"pixel art, no humans, game asset, one single long horizontal platform, 2d side-scroller ground tile, perfectly flat top surface, side view, "+p+", centered, simple white background, bold outline, masterpiece, best quality",ELIN,2,1024,512,'perspective, isometric, multiple views, character')
T=["lush green grass on top with small flowers, brown soil and stones below","mint crystal grass on top, translucent aqua glass rock below","golden sand on top, carved sandstone bricks with patterned tiles below","thick white snow on top, dark blue stone bricks with brass gears below","polished white marble slab with gold trim on top, ornate white marble bricks below, blue vines","cracked grey ash stone on top, dead dark rocks with faint teal glowing cracks below"]
for i,t in enumerate(T): tile(f'tl{i+1}',t)
for i in (0,1,4): add('tile2',f'tl{i+1}x',"pixel art, no humans, long horizontal brick wall strip, very wide, front view, orthographic, 2d side-scrolling platformer ground tileset strip, full width, "+T[i]+", centered, simple white background, bold outline, masterpiece",ELIN,3,1024,512,'cube, perspective, isometric, multiple views, character')
def props(id,p,n=2): add('prop',id,"pixel art, no humans, game asset sheet, collection of separate objects, wide spacing between objects, "+p+", front view, 2d side-scrolling mmorpg decoration sprites, bold outline, vibrant colors, simple white background, masterpiece, best quality",ELIN,n,1024,1024,'character, text, isometric, ground')
props('pr1',"orange roof cottage house, round leafy tree, wooden fence, fishing boat, barrel, flower bush, street lamp, wooden signpost")
props('pr2',"round glass greenhouse cottage, translucent crystal tree, glass lantern post, aqua crystal cluster, glass flowers, mushroom, wooden signpost")
props('pr3',"striped red and yellow market tent, sandstone house, palm tree, cactus, hanging lantern post, treasure jars, carpet stall")
props('pr4',"snowy brick house with clock, snow covered pine tree, brass gear statue, street lamp with snow, stack of books, ice crystal, snow bush")
props('pr5',"white marble house with blue dome roof, trimmed round garden tree, marble pillar, golden bell statue, marble fountain, blue flower planter, gold lamp post")
props('pr6',"ruined stone house, dead petrified tree, broken column, campfire, grey tent, tombstone, broken bell, glowing teal crystal")
add('prop','pr_misc',"pixel art, no humans, game asset sheet, collection of separate objects, wide spacing, closed treasure chest, open treasure chest full of gold, wooden notice board with papers, blacksmith anvil with hammer, blue swirling magic portal gate, small sky airship boat, big cracked bronze bell, shiny golden bell, bold outline, vibrant colors, simple white background, masterpiece",ELIN,3)
# 소품은 시트로 뽑으면 도트가 뭉개져서 하나씩 따로 뽑는다
def one(id,p,w=768,h=768): add('prop1',id,"pixel art, no humans, game asset, single object, one "+p+", front view, 2d side-scrolling mmorpg decoration sprite, centered, whole object visible, bold outline, detailed shading, vibrant colors, simple white background, masterpiece, best quality",ELIN,1,w,h,'character, text, isometric, multiple objects, ground, landscape, cropped')
ONE={'pr1':["cute cottage house with orange tile roof, wooden door, chimney","big round leafy green tree","stack of wooden barrels and a fishing net","blooming pink and yellow flower bush","tall iron street lamp with warm light"],
'pr2':["cute round glass greenhouse cottage with aqua dome roof","tall translucent aqua crystal tree with glowing leaves","big aqua crystal cluster","group of glowing glass mushrooms","tall wooden post with hanging glass lantern"],
'pr3':["market stall tent with red and yellow striped cloth, fruits and jars","tall palm tree","colorful painted clay jars and rolled carpets","round cactus with pink flowers","tall wooden pole with hanging colorful paper lanterns"],
'pr4':["snowy brick house with a big clock on the wall, warm windows","tall pine tree covered with snow","big brass gear statue with snow","tall stack of old books with snow on top","tall street lamp covered with snow, warm light"],
'pr5':["elegant white marble house with blue dome roof and gold trim","trimmed round topiary garden tree in marble pot","white marble fountain with blue water","marble planter with blue roses","tall ornate golden lamp post"],
'pr6':["grey worn camp tent with patches","dead petrified grey tree, bare branches","broken grey marble column ruin","small campfire with logs","broken leaning old lamp post, faint teal light"]}
for k,v in ONE.items():
    for n,q in zip(['house','tree','deco1','deco2','lamp'],v): one(f'{k}_{n}',q,512 if n=='lamp' else 768)
for n,q in {'chest':"closed wooden treasure chest with gold trim",'chest2':"open treasure chest full of shining gold coins",'board':"wooden notice board with pinned papers",'anvil':"blacksmith anvil with hammer on a wooden stump",'portal':"swirling blue magic portal, oval vortex of light",'boat':"small wooden sky airship boat with white sail and propeller",'bellx':"giant old bronze bell with big cracks, hanging from a wooden frame",'bell':"giant shining golden bell with ornate patterns, hanging from a wooden frame"}.items(): one('pr_'+n,q)
# --- 외모 꾸미기: 머리 모양 다섯 가지 더 (머리색·피부·눈·옷색은 게임에서 물들인다) ---
STYLE={'b':("1boy","dark teal messy wolf cut medium hair"),'c':("1girl","dark teal short bob cut hair"),'d':("1girl","dark teal very long straight hair"),'e':("1girl","dark teal high ponytail hair"),'f':("1girl","dark teal long twintails hair"),
'g':("1girl","dark teal long wavy hair"),'h':("1girl","dark teal long side braid hair"),'i':("1girl","dark teal double bun hair"),'j':("1boy","dark teal long low ponytail hair")}
WEAR={'novice':"plain beige shirt, navy open coat, brown boots, holding short sword",'knight':"navy blue coat with gold trim, silver shoulder armor, brown boots, holding longsword",'archer':"green hooded cape, leather vest, brown boots, holding wooden longbow",'mage':"long violet robe coat with gold star embroidery, brown boots, holding star crystal staff",'drum':"long black coat with crimson trim, crimson sash, black boots, holding two short red drumstick blades",'priest':"white and sky blue priest robe with gold trim, brown boots, holding golden handbell scepter"}
for k,(g,h) in STYLE.items():
    for c,w in WEAR.items(): add('style',f'h_{c}{k}',f"{g}, chibi, super deformed, 2.5 heads tall, big round head, short body, small hands and feet, young adventurer, ({h}:1.35), big brown eyes, white scarf, {w}, full body, from side, facing left, pixel art, simple white background, multiple views, sprite sheet, same character in six separate poses arranged in 3x2 grid with wide spacing, top row: standing idle, walking with left leg forward, walking with right leg forward, bottom row: raising weapon overhead, swinging weapon forward lunge, jumping in midair",ELIN,1,1024,768,'red hair, brown hair, black hair, blonde hair, front view, from behind')
    port('p_hero'+k,f"{g}, young adventurer, ({h}:1.35), brown eyes, white scarf, navy open coat, high collar shirt, gentle confident smile")
for n,q in {'cat':"black cat ears headband",'ribbon':"big red hair ribbon bow",'crown':"small golden crown with blue gem",'flower':"flower crown wreath with pink and white flowers",'witch':"purple witch hat with gold star",'straw':"straw hat with red band",'goggle':"brass aviator goggles headband",'halo':"golden glowing angel halo ring, tilted",'horn':"pair of small dark curved horns",'bell':"golden bell hair ornament with blue ribbon"}.items(): one('ac_'+n,q,512)
# --- 아이템 ---
def icon(id,p,n=2): add('icon',id,"pixel art, no humans, rpg item icons sheet, "+p+", neatly arranged in grid with wide spacing, each item separate, bold dark outline, shiny, vibrant colors, simple white background, masterpiece, best quality",ELIN,n,1024,1024,'character, text, hands')
icon('i_sword',"nine different fantasy swords, diagonal, from simple iron sword to glorious golden bell greatsword with blue glow",2)
icon('i_bow',"nine different fantasy bows, from simple wooden bow to glorious emerald winged bow",2)
icon('i_staff',"nine different fantasy magic staves, diagonal, from wooden wand to glorious star crystal staff",2)
icon('i_drum',"nine different paired drumsticks daggers and small red hand drums, black and crimson, glorious",2)
icon('i_bell',"nine different holy handbells and golden scepters with bells, white and gold, glorious",2)
icon('i_helm',"nine different fantasy helmets, hats and crowns, leather, silver, crystal, golden",2)
icon('i_armor',"nine different fantasy chest armors and robes, no person, leather, silver, crystal, golden",2)
icon('i_glove',"nine different pairs of fantasy gloves and gauntlets, leather, silver, crystal, golden",2)
icon('i_boot',"nine different pairs of fantasy boots, leather, silver, crystal, golden",2)
icon('i_misc',"red potion, blue potion, gold coin pile, glowing teal crystal shard, seashell, glass acorn, old gold coin with mask, brass gear, white feather, open notebook, scroll, glowing pink heart shard",3)
# --- 효과 (검은 바탕, 밝게 겹쳐 그림) ---
def fx(id,p,n=2): add('fx',id,"pixel art, no humans, game visual effect sprite, "+p+", glowing, on pure black background, high contrast, vibrant luminous colors, centered, masterpiece",ELIN,n,768,768,'character, weapon, white background, border')
fx('fx_slash',"one huge crescent sword slash arc, golden and white energy with sparks")
fx('fx_slashb',"one huge crescent slash arc, crimson and black red energy with sparks")
fx('fx_circle',"round magic circle seal with stars and runes, violet and gold light, front view, symmetrical")
fx('fx_boom',"big star shaped magical explosion burst, violet, pink and gold")
fx('fx_bell',"translucent golden holy bell spirit with radiant light rays and ring shockwave")
fx('fx_wind',"spiraling green wind tornado with feathers and leaves")
fx('fx_arrow',"one horizontal glowing emerald energy arrow with long wind trail pointing right")
fx('fx_drum',"crimson taiko drum shockwave rings with red lightning, circular burst")
fx('fx_holy',"vertical pillar of holy light with golden feathers and sparkles, blue white")
fx('fx_ice',"cluster of sharp ice crystal spikes bursting upward, cyan")
fx('fx_fire',"purple ghost flame explosion")
fx('fx_phoenix',"giant emerald wind phoenix bird spirit flying right, long glowing tail")
if __name__=='__main__':
    g=sys.argv[1:] or list(J); json.dump([j for k in g for j in J[k]],sys.stdout,ensure_ascii=False,indent=0)
