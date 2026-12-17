/**
 * Catálogo base de desbloque.kids. Todo es contenido (no lógica): el panel administrativo puede sumar, editar y
 * desactivar elementos (ver content.ts) sin tocar el código.
 */
import type { Accessory, Character, EggType, GameMeta, HiddenObject, Mission, Place, Rarity, Slot } from './types.js';

export const BODY_COLORS = ['#7057F5', '#F2673F', '#2EABA1', '#E8A55B', '#F2C94C', '#4C9BE8', '#E86FA8', '#6BCB77'];

const acc = (id: string, name: string, slot: Slot, rarity: Rarity, artKey: string, source: 'free' | 'egg', tint?: string): Accessory =>
  ({ id, name, slot, rarity, artKey, tint, source, active: true });

export const ACCESSORIES: Accessory[] = [
  // Rostros
  acc('face-feliz', 'Contento', 'face', 'common', 'face-happy', 'free'),
  acc('face-guino', 'Guiño', 'face', 'common', 'face-wink', 'free'),
  acc('face-sorpresa', 'Sorpresa', 'face', 'common', 'face-surprised', 'free'),
  acc('face-sueno', 'Soñoliento', 'face', 'common', 'face-sleepy', 'egg'),
  acc('face-canchero', 'Canchero', 'face', 'rare', 'face-cool', 'egg'),
  acc('face-estrellas', 'Ojos de estrella', 'face', 'epic', 'face-star', 'egg'),
  // Anteojos
  acc('gl-redondos', 'Redondos', 'glasses', 'common', 'glasses-round', 'free'),
  acc('gl-cuadrados', 'Cuadrados', 'glasses', 'common', 'glasses-square', 'free', '#2EABA1'),
  acc('gl-sol', 'De sol', 'glasses', 'common', 'glasses-sun', 'egg'),
  acc('gl-corazon', 'Corazones', 'glasses', 'rare', 'glasses-heart', 'egg'),
  acc('gl-estrella', 'Estrellas', 'glasses', 'epic', 'glasses-star', 'egg'),
  acc('gl-pixel', 'Pixelados', 'glasses', 'rare', 'glasses-pixel', 'egg'),
  // Gorros y sombreros
  acc('hw-gorro', 'Gorro de lana', 'headwear', 'common', 'hat-beanie', 'free', '#F2673F'),
  acc('hw-gorra', 'Gorra', 'headwear', 'common', 'hat-cap', 'free', '#4C9BE8'),
  acc('hw-pompon', 'Gorro con pompón', 'headwear', 'common', 'hat-pompom', 'egg', '#E86FA8'),
  acc('hw-cumple', 'Gorro de cumple', 'headwear', 'common', 'hat-party', 'egg'),
  acc('hw-paja', 'Sombrero de paja', 'headwear', 'rare', 'hat-straw', 'egg'),
  acc('hw-explorador', 'Sombrero explorador', 'headwear', 'rare', 'hat-explorer', 'egg'),
  acc('hw-mago', 'Sombrero de mago', 'headwear', 'epic', 'hat-wizard', 'egg'),
  acc('hw-corona', 'Corona', 'headwear', 'legendary', 'hat-crown', 'egg'),
  // Bufandas
  acc('sc-rayas', 'Bufanda de rayas', 'scarf', 'common', 'scarf-stripes', 'free'),
  acc('sc-lana', 'Bufanda de lana', 'scarf', 'common', 'scarf-knit', 'egg', '#2EABA1'),
  acc('sc-arcoiris', 'Bufanda arcoíris', 'scarf', 'epic', 'scarf-rainbow', 'egg'),
  // Collares
  acc('nc-caracol', 'Collar de caracolas', 'necklace', 'common', 'neck-shells', 'free'),
  acc('nc-medalla', 'Medalla', 'necklace', 'rare', 'neck-medal', 'egg'),
  acc('nc-flores', 'Guirnalda de flores', 'necklace', 'rare', 'neck-flowers', 'egg'),
  acc('nc-qr', 'Colgante de exploración', 'necklace', 'epic', 'neck-pendant', 'egg'),
  // Ropa
  acc('cl-rayas', 'Remera de rayas', 'clothes', 'common', 'clothes-stripes', 'free'),
  acc('cl-buzo', 'Buzo', 'clothes', 'common', 'clothes-hoodie', 'free', '#7057F5'),
  acc('cl-jardinero', 'Jardinero', 'clothes', 'rare', 'clothes-overall', 'egg'),
  acc('cl-chaleco', 'Chaleco de explorador', 'clothes', 'rare', 'clothes-vest', 'egg'),
  acc('cl-capa', 'Capa', 'clothes', 'epic', 'clothes-cape', 'egg'),
  // Auriculares
  acc('hp-clasicos', 'Auriculares', 'headphones', 'common', 'phones-classic', 'free'),
  acc('hp-gatito', 'Auriculares de gatito', 'headphones', 'rare', 'phones-cat', 'egg'),
  acc('hp-neon', 'Auriculares de neón', 'headphones', 'epic', 'phones-neon', 'egg'),
  // Accesorios
  acc('ac-mochila', 'Mochila', 'accessory', 'common', 'acc-backpack', 'free'),
  acc('ac-mono', 'Moño', 'accessory', 'common', 'acc-bowtie', 'egg'),
  acc('ac-flor', 'Flor en la oreja', 'accessory', 'common', 'acc-flower', 'egg'),
  acc('ac-lupa', 'Lupa', 'accessory', 'rare', 'acc-magnifier', 'egg'),
  acc('ac-mariposa', 'Mariposa en el hombro', 'accessory', 'rare', 'acc-butterfly', 'egg'),
  acc('ac-varita', 'Varita de estrellas', 'accessory', 'legendary', 'acc-wand', 'egg'),
  // Marcos
  acc('fr-redondo', 'Marco redondo', 'frame', 'common', 'frame-round', 'free'),
  acc('fr-puntos', 'Marco de puntitos', 'frame', 'common', 'frame-dots', 'egg'),
  acc('fr-hojas', 'Marco de hojas', 'frame', 'rare', 'frame-leaves', 'egg'),
  acc('fr-estrellas', 'Marco de estrellas', 'frame', 'epic', 'frame-stars', 'egg'),
  acc('fr-dorado', 'Marco dorado', 'frame', 'legendary', 'frame-gold', 'egg'),
  // Fondos
  acc('bg-cielo', 'Cielo', 'background', 'common', 'bg-sky', 'free'),
  acc('bg-pradera', 'Pradera', 'background', 'common', 'bg-meadow', 'egg'),
  acc('bg-noche', 'Noche estrellada', 'background', 'rare', 'bg-night', 'egg'),
  acc('bg-bosque', 'Bosque', 'background', 'rare', 'bg-forest', 'egg'),
  acc('bg-arcoiris', 'Arcoíris', 'background', 'epic', 'bg-rainbow', 'egg'),
  acc('bg-galaxia', 'Galaxia', 'background', 'legendary', 'bg-galaxy', 'egg'),
  // Compañeros
  acc('co-mariquita', 'Mariquita', 'companion', 'common', 'comp-ladybug', 'egg'),
  acc('co-caracol', 'Caracol', 'companion', 'common', 'comp-snail', 'egg'),
  acc('co-bloqui', 'Bloqui chiquito', 'companion', 'rare', 'comp-bloqui', 'egg'),
  acc('co-rumbi', 'Rumbi chiquito', 'companion', 'rare', 'comp-rumbi', 'egg'),
  acc('co-firu', 'Firu chiquito', 'companion', 'epic', 'comp-firu', 'egg'),
];

export const ITEM_BY_ID = new Map(ACCESSORIES.map((a) => [a.id, a]));
export const FREE_ITEM_IDS = ACCESSORIES.filter((a) => a.source === 'free').map((a) => a.id);

export const DEFAULT_AVATAR = { color: '#7057F5', face: 'face-feliz', background: 'bg-cielo', frame: 'fr-redondo' } as const;

export const CHARACTERS: Character[] = [
  {
    id: 'bloqui', name: 'Bloqui', role: 'El que lo desbloquea todo', color: '#7057F5', image: '/brand/bloqui.svg', active: true,
    personality: 'Curioso y entusiasta. Le encanta descubrir cómo funcionan las cosas y celebrar cada logro.',
    lines: {
      welcome: ['¡Hola! Soy Bloqui. ¿Qué vamos a desbloquear hoy?', '¡Qué bueno verte! Hay un montón de secretos esperando.'],
      place: ['Mirá bien: siempre hay algo escondido.', 'Si algo no sale, probá de nuevo. ¡Así se aprende!'],
      win: ['¡Lo lograste! Qué orgullo.', '¡Desbloqueado! Sabía que podías.'],
      egg: ['¡Un huevo misterioso! ¿Qué habrá adentro?'],
      tip: ['Pedile a un adulto que te muestre cómo cuidar el agua en tu casa.'],
    },
  },
  {
    id: 'rumbi', name: 'Rumbi', role: 'La exploradora', color: '#F2673F', image: '/brand/rumbi.svg', active: true,
    personality: 'Aventurera y valiente, pero siempre prudente: explora acompañada y avisa antes de ir a cualquier lado.',
    lines: {
      welcome: ['¡Hola, soy Rumbi! Armé la mochila: ¿exploramos?', '¡A explorar! Pero siempre con un adulto cuando salimos de casa.'],
      place: ['Un buen explorador mira, escucha y pregunta.', 'Esta zona tiene secretos. ¿Los encontrás?'],
      win: ['¡Excelente exploración!', '¡Misión cumplida!'],
      egg: ['¡Encontraste un huevo! Abrilo con cuidado.'],
      tip: ['Si querés explorar el barrio de verdad, hacelo siempre acompañado de un adulto.'],
    },
  },
  {
    id: 'firu', name: 'Firu', role: 'El amigo de los animales', color: '#E8A55B', image: '/brand/firu.svg', active: true,
    personality: 'Tierno y tranquilo. Quiere que todos los animales tengan agua, cariño y un hogar.',
    lines: {
      welcome: ['¡Guau! Soy Firu. ¿Charlamos de animales?', '¡Hola! Hoy es un lindo día para aprender algo nuevo.'],
      place: ['Los animales merecen respeto y cuidado.', '¿Sabías que cada animal es distinto?'],
      win: ['¡Guau, qué bien!', '¡Muy bien! Mi cola no para de moverse.'],
      egg: ['¡Guau! ¡Un huevo!'],
      tip: ['Si ves un animal que no conocés, no te acerques: avisale a un adulto.'],
    },
  },
];

export const PLACES: Place[] = [
  { id: 'plaza', name: 'Plaza de las Aventuras', character: 'bloqui', blurb: 'El punto de encuentro. Acá empieza todo.', color: '#F2C94C', ageBands: ['4-6', '7-9', '10-12'], x: 50, y: 52, active: true },
  { id: 'bosque', name: 'Bosque de Firu', character: 'firu', blurb: 'Árboles altos, hojas por todos lados y objetos escondidos.', color: '#2E8B57', ageBands: ['4-6', '7-9', '10-12'], x: 18, y: 30, active: true },
  { id: 'taller', name: 'Taller de Rumbi', character: 'rumbi', blurb: 'Piezas, engranajes y rompecabezas para armar.', color: '#F2673F', ageBands: ['4-6', '7-9', '10-12'], x: 80, y: 28, active: true },
  { id: 'laboratorio', name: 'Laboratorio de Bloqui', character: 'bloqui', blurb: 'Preguntas, experimentos y mucha curiosidad.', color: '#7057F5', ageBands: ['7-9', '10-12'], x: 82, y: 66, active: true },
  { id: 'ciudad', name: 'Ciudad de los Oficios', character: 'rumbi', blurb: 'Conocé a quienes hacen funcionar tu barrio.', color: '#4C9BE8', ageBands: ['4-6', '7-9', '10-12'], x: 50, y: 18, active: true },
  { id: 'animales', name: 'Mundo de los Animales', character: 'firu', blurb: 'Aprendé a conocer y respetar a los animales.', color: '#E8A55B', ageBands: ['4-6', '7-9', '10-12'], x: 16, y: 66, active: true },
  { id: 'isla', name: 'Isla de los Misterios', character: 'bloqui', blurb: 'Nada es lo que parece. Fijate bien.', color: '#2EABA1', ageBands: ['4-6', '7-9', '10-12'], x: 32, y: 86, active: true },
  { id: 'jardin', name: 'Jardín de la Naturaleza', character: 'firu', blurb: 'Plantas, flores y cuidado del ambiente.', color: '#6BCB77', ageBands: ['4-6', '7-9', '10-12'], x: 68, y: 88, active: true },
];

export const GAMES: GameMeta[] = [
  { id: 'memoria', name: 'Parejas de la plaza', placeId: 'plaza', blurb: 'Da vuelta las cartas y encontrá las parejas.', ageBands: ['4-6', '7-9', '10-12'], active: true },
  { id: 'creatividad', name: 'Taller de dibujo', placeId: 'plaza', blurb: 'Dibujá con colores y sellos. No se guarda ni se comparte: es solo tuyo.', ageBands: ['4-6', '7-9', '10-12'], active: true },
  { id: 'rompecabezas', name: 'Rompecabezas deslizante', placeId: 'taller', blurb: 'Deslizá las piezas hasta armar la imagen.', ageBands: ['4-6', '7-9', '10-12'], active: true },
  { id: 'logica', name: '¿Qué sigue?', placeId: 'taller', blurb: 'Descubrí la regla y completá la secuencia.', ageBands: ['7-9', '10-12'], active: true },
  { id: 'objetos', name: 'Objetos escondidos', placeId: 'bosque', blurb: 'Encontrá todo lo que se esconde en el bosque.', ageBands: ['4-6', '7-9', '10-12'], active: true },
  { id: 'preguntas', name: 'Preguntas del laboratorio', placeId: 'laboratorio', blurb: 'Poné a prueba lo que sabés.', ageBands: ['7-9', '10-12'], active: true },
  { id: 'asociacion', name: 'Quién hace qué', placeId: 'ciudad', blurb: 'Unir a cada persona con lo que hace.', ageBands: ['4-6', '7-9', '10-12'], active: true },
  { id: 'animales', name: '¿Qué animal es?', placeId: 'animales', blurb: 'Reconocé a cada animal.', ageBands: ['4-6', '7-9', '10-12'], active: true },
  { id: 'diferencias', name: 'Encontrá las diferencias', placeId: 'isla', blurb: 'Dos islas casi iguales. ¿Qué cambió?', ageBands: ['4-6', '7-9', '10-12'], active: true },
  { id: 'naturaleza', name: 'Cuidemos el ambiente', placeId: 'jardin', blurb: 'Separá los residuos y cuidá la naturaleza.', ageBands: ['4-6', '7-9', '10-12'], active: true },
];

const A: ('4-6' | '7-9' | '10-12')[] = ['4-6', '7-9', '10-12'];
const B: ('4-6' | '7-9' | '10-12')[] = ['7-9', '10-12'];

export const MISSIONS: Mission[] = [
  {
    id: 'firu-busca-hogar', title: 'Firu busca hogar', area: 'animal', character: 'firu', placeId: 'animales', ageBands: A, active: true,
    intro: 'Algunos perros y gatos no tienen una familia. Firu quiere que aprendas cómo ayudar de la forma correcta.',
    steps: [
      { id: 's1', type: 'learn', title: 'Todos merecen un hogar', text: 'Hay perros y gatos que viven en la calle porque nadie los cuida. Un hogar es un lugar con agua, comida, cariño y alguien que se ocupa de ellos.' },
      { id: 's2', type: 'learn', title: 'Adoptar es para siempre', text: 'Adoptar de forma responsable es sumar a un animal a la familia por toda su vida: se lo cuida cuando está sano y cuando está enfermo, y no se lo abandona.' },
      { id: 's3', type: 'quiz', question: '¿Qué necesita un perro para estar bien?', options: ['Solo juguetes', 'Agua, comida, paseo, cariño y veterinario', 'Estar solo todo el día'], answer: 1, explain: 'Un perro necesita agua fresca, comida, paseos, cariño y control del veterinario.' },
      { id: 's4', type: 'withAdult', title: 'Charla en familia', text: 'Hablá con un adulto: ¿qué cosas necesitaría un perro o un gato para vivir bien en tu casa? Escribanlas juntos en un papel.', safety: 'Esta actividad se hace con un adulto. No te acerques a animales que no conocés.' },
    ],
    reward: { stars: 6, eggs: 1 },
  },
  {
    id: 'agua-para-todos', title: 'Agua para todos', area: 'animal', character: 'firu', placeId: 'animales', ageBands: A, active: true,
    intro: 'El agua fresca es vital para todos los animales, sobre todo cuando hace calor.',
    steps: [
      { id: 's1', type: 'learn', title: 'Un recipiente con agua', text: 'Los animales también tienen sed. Con calor, necesitan tomar agua limpia y fresca varias veces al día. Algunos comercios dejan un recipiente con agua en la vereda.' },
      { id: 's2', type: 'quiz', question: '¿Cómo tiene que ser el agua para un animal?', options: ['Limpia y fresca', 'Sucia, no importa', 'Muy caliente'], answer: 0, explain: 'El agua limpia y fresca los cuida de enfermarse y los refresca.' },
      { id: 's3', type: 'withAdult', title: 'Mirá tu barrio', text: 'Con un adulto, fijate si en tu casa o en tu barrio hay un lugar con agua para animales. Si no hay, pueden pensar dónde podría ponerse.', safety: 'Salí siempre con un adulto. No te acerques ni toques a animales que no conocés.' },
    ],
    reward: { stars: 5, eggs: 1 },
  },
  {
    id: 'respeto-animal', title: 'Respetar a los animales', area: 'animal', character: 'firu', placeId: 'bosque', ageBands: A, active: true,
    intro: 'Cuidar a los animales empieza por saber cómo comportarse cerca de ellos.',
    steps: [
      { id: 's1', type: 'learn', title: 'Reglas de Firu', text: 'Si ves un animal que no conocés: no te acerques, no lo toques, no le grites y no le des de comer. Avisale a un adulto. Los animales también pueden asustarse.' },
      { id: 's2', type: 'quiz', question: 'Ves un perro que no conocés en la vereda. ¿Qué hacés?', options: ['Me acerco a acariciarlo', 'Me quedo tranquilo y le aviso a un adulto', 'Le grito para que se vaya'], answer: 1, explain: 'Lo mejor es mantener la calma, no acercarse y avisar a un adulto.' },
      { id: 's3', type: 'quiz', question: '¿Puedo darle de comer mi comida a un animal que no es mío?', options: ['Sí, siempre', 'No, primero hay que preguntarle a un adulto'], answer: 1, explain: 'Algunas comidas les hacen mal. Siempre hay que consultar a un adulto.' },
    ],
    reward: { stars: 4, eggs: 1 },
  },
  {
    id: 'comercios-con-huella', title: 'Comercios que ayudan', area: 'animal', character: 'firu', placeId: 'ciudad', ageBands: B, active: true,
    intro: 'Algunos comercios de tu zona se suman para ayudar a los perros de la calle, por ejemplo con un recipiente de agua.',
    steps: [
      { id: 's1', type: 'learn', title: 'Pequeños gestos', text: 'Hay comercios que ayudan a los animales de distintas maneras: agua fresca, difusión de perros perdidos o en adopción, o colaboración con quienes los rescatan. Cada uno ayuda como puede.' },
      { id: 's2', type: 'quiz', question: '¿Cuál de estas es una forma de ayudar a los animales de la calle?', options: ['Dejar agua fresca en un recipiente limpio', 'Perseguirlos', 'Ignorar que existen'], answer: 0, explain: 'Un recipiente con agua limpia es un gesto simple que ayuda.' },
      { id: 's3', type: 'withAdult', title: 'Buscá un gesto', text: 'Pedile a un adulto que te muestre algún lugar de tu zona que ayude a los animales, o pensá con él una forma de ayudar en tu casa.', safety: 'Esta actividad se hace siempre con un adulto. No hace falta que hables con desconocidos.' },
    ],
    reward: { stars: 6, eggs: 1 },
  },
  {
    id: 'detective-de-arboles', title: 'Detective de árboles', area: 'nature', character: 'firu', placeId: 'jardin', ageBands: A, active: true,
    intro: 'Los árboles nos dan sombra, aire limpio y casa a muchos animales.',
    steps: [
      { id: 's1', type: 'learn', title: 'Árboles de Argentina', text: 'El ceibo tiene flores rojas y es la flor nacional argentina. El jacarandá se llena de flores violetas en primavera. El palo borracho tiene el tronco con espinas y flores rosadas.' },
      { id: 's2', type: 'quiz', question: '¿Cuál es la flor nacional argentina?', options: ['El ceibo', 'El jacarandá', 'El pino'], answer: 0, explain: 'La flor del ceibo es roja y es la flor nacional argentina.' },
      { id: 's3', type: 'withAdult', title: 'Un árbol de tu cuadra', text: 'Con un adulto, mirá un árbol cerca de tu casa: ¿cómo son sus hojas? ¿Tiene flores o frutos? Dibujalo después.', safety: 'Salí siempre con un adulto y mirá desde lejos: no te subas a los árboles.' },
    ],
    reward: { stars: 5, eggs: 1 },
  },
  {
    id: 'reciclar-es-jugar', title: 'Reciclar es jugar', area: 'nature', character: 'bloqui', placeId: 'jardin', ageBands: A, active: true,
    intro: 'Separar los residuos ayuda a cuidar el ambiente.',
    steps: [
      { id: 's1', type: 'learn', title: 'Papel, cartón, vidrio, plástico y metal', text: 'Muchos de esos materiales se pueden reciclar si están limpios y secos. Lo que se ensució con comida es más difícil de reciclar. Cada ciudad tiene sus reglas, un adulto puede ayudarte a conocerlas.' },
      { id: 's2', type: 'quiz', question: '¿Cuál de estas cosas se puede reciclar?', options: ['Una botella de plástico limpia', 'Una cáscara de banana', 'Un pañuelo usado'], answer: 0, explain: 'Una botella de plástico limpia se puede reciclar. La cáscara puede ir al compost.' },
      { id: 's3', type: 'withAdult', title: 'Separemos en casa', text: 'Con un adulto, elegí un material (por ejemplo, el papel) y juntenlo en un lugar aparte durante una semana.', safety: 'Con un adulto. No toques vidrios rotos ni objetos filosos.' },
    ],
    reward: { stars: 5, eggs: 1 },
  },
  {
    id: 'cuidar-el-agua', title: 'Cuidemos el agua', area: 'nature', character: 'bloqui', placeId: 'laboratorio', ageBands: A, active: true,
    intro: 'El agua es de todos y hay que cuidarla.',
    steps: [
      { id: 's1', type: 'learn', title: 'Cada gota cuenta', text: 'Cerrar la canilla mientras te lavás los dientes y arreglar las canillas que pierden ayuda a no desperdiciar agua.' },
      { id: 's2', type: 'quiz', question: '¿Qué ayuda a cuidar el agua?', options: ['Cerrar la canilla mientras me lavo los dientes', 'Dejar la canilla abierta', 'Jugar con la manguera todo el día'], answer: 0, explain: 'Cerrar la canilla cuando no la usás ahorra mucha agua.' },
    ],
    reward: { stars: 3, eggs: 0 },
  },
  {
    id: 'oficios-del-barrio', title: 'Los oficios de mi barrio', area: 'community', character: 'rumbi', placeId: 'ciudad', ageBands: A, active: true,
    intro: 'Cada día muchas personas trabajan para que tu barrio funcione.',
    steps: [
      { id: 's1', type: 'learn', title: 'Todos ayudamos', text: 'El panadero hace el pan, la médica cuida la salud, el docente enseña, la veterinaria cuida a los animales y el carpintero arregla muebles. Cada oficio es importante.' },
      { id: 's2', type: 'quiz', question: '¿Quién cuida la salud de los animales?', options: ['La veterinaria', 'El panadero', 'El carpintero'], answer: 0, explain: 'Las veterinarias y los veterinarios cuidan la salud de los animales.' },
      { id: 's3', type: 'withAdult', title: 'Charlá con alguien', text: 'Preguntale a un adulto de tu familia qué trabajo hace o hizo, y qué es lo que más le gusta de su oficio.', safety: 'Hacelo con alguien de tu familia o de confianza.' },
    ],
    reward: { stars: 5, eggs: 1 },
  },
  {
    id: 'solidaridad', title: 'Gestos solidarios', area: 'community', character: 'bloqui', placeId: 'plaza', ageBands: A, active: true,
    intro: 'Ser solidario es pensar en los demás. A veces con un gesto muy chiquito.',
    steps: [
      { id: 's1', type: 'learn', title: 'Pequeñas acciones', text: 'Saludar, compartir, ayudar a cargar algo pesado o cuidar un espacio común son gestos solidarios. Las comunidades se hacen con muchos gestos chiquitos.' },
      { id: 's2', type: 'quiz', question: '¿Cuál es un gesto solidario?', options: ['Ayudar a un vecino a cargar las bolsas', 'Hacer ruido a propósito', 'Ensuciar la plaza'], answer: 0, explain: 'Ayudar a otros y cuidar los espacios comunes es ser solidario.' },
    ],
    reward: { stars: 3, eggs: 0 },
  },
];

const pick = (...ids: string[]) => ids;

export const EGGS: EggType[] = [
  { id: 'huevo-plaza', name: 'Huevo de la Plaza', placeId: 'plaza', active: true, pool: pick('face-sueno', 'gl-sol', 'hw-pompon', 'hw-cumple', 'ac-mono', 'fr-puntos', 'sc-lana', 'co-mariquita', 'hw-corona', 'nc-medalla') },
  { id: 'huevo-bosque', name: 'Huevo del Bosque', placeId: 'bosque', active: true, pool: pick('bg-bosque', 'fr-hojas', 'hw-explorador', 'cl-chaleco', 'ac-lupa', 'co-caracol', 'co-firu', 'bg-pradera') },
  { id: 'huevo-taller', name: 'Huevo del Taller', placeId: 'taller', active: true, pool: pick('gl-pixel', 'hp-gatito', 'hp-neon', 'cl-jardinero', 'face-canchero', 'co-rumbi', 'nc-qr') },
  { id: 'huevo-laboratorio', name: 'Huevo del Laboratorio', placeId: 'laboratorio', active: true, pool: pick('hw-mago', 'gl-estrella', 'face-estrellas', 'bg-noche', 'co-bloqui', 'ac-varita') },
  { id: 'huevo-ciudad', name: 'Huevo de la Ciudad', placeId: 'ciudad', active: true, pool: pick('hw-paja', 'cl-capa', 'sc-arcoiris', 'nc-flores', 'gl-corazon', 'ac-flor') },
  { id: 'huevo-animales', name: 'Huevo de los Animales', placeId: 'animales', active: true, pool: pick('co-mariquita', 'co-caracol', 'co-firu', 'hp-gatito', 'ac-mariposa', 'fr-hojas') },
  { id: 'huevo-isla', name: 'Huevo de la Isla', placeId: 'isla', active: true, pool: pick('bg-galaxia', 'bg-arcoiris', 'fr-estrellas', 'fr-dorado', 'face-estrellas', 'ac-varita') },
  { id: 'huevo-jardin', name: 'Huevo del Jardín', placeId: 'jardin', active: true, pool: pick('ac-flor', 'ac-mariposa', 'nc-flores', 'bg-pradera', 'fr-hojas', 'co-mariquita') },
];

/** Objetos escondidos: 3 estrellitas y 1 huevo por lugar. Posiciones en porcentaje de la escena. */
const hid = (placeId: string, glyphs: [string, string][], egg: [string, string]): HiddenObject[] => [
  ...glyphs.map(([glyph, label], i): HiddenObject => ({ id: `${placeId}-${i + 1}`, placeId, label, glyph, x: [18, 62, 83][i], y: [72, 36, 66][i], kind: 'star' })),
  { id: `${placeId}-huevo`, placeId, label: egg[1], glyph: egg[0], x: 40, y: 82, kind: 'egg', eggId: `huevo-${placeId}` },
];
export const HIDDEN: HiddenObject[] = [
  ...hid('plaza', [['star', 'Una estrella'], ['key', 'Una llave'], ['leaf', 'Una hoja']], ['egg', 'Un huevo misterioso']),
  ...hid('bosque', [['acorn', 'Una bellota'], ['mushroom', 'Un hongo'], ['bone', 'Un hueso para Firu']], ['egg', 'Un huevo entre las raíces']),
  ...hid('taller', [['gear', 'Un engranaje'], ['key', 'Una llave'], ['star', 'Una estrella']], ['egg', 'Un huevo en el estante']),
  ...hid('laboratorio', [['flask', 'Un frasquito'], ['star', 'Una estrella'], ['gear', 'Un engranaje']], ['egg', 'Un huevo en la mesada']),
  ...hid('ciudad', [['key', 'Una llave'], ['star', 'Una estrella'], ['leaf', 'Una hoja']], ['egg', 'Un huevo en un balcón']),
  ...hid('animales', [['bone', 'Un hueso'], ['feather', 'Una pluma'], ['shell', 'Una caracola']], ['egg', 'Un huevo en el nido']),
  ...hid('isla', [['shell', 'Una caracola'], ['star', 'Una estrella'], ['key', 'Una llave']], ['egg', 'Un huevo en la arena']),
  ...hid('jardin', [['leaf', 'Una hoja'], ['mushroom', 'Un hongo'], ['feather', 'Una pluma']], ['egg', 'Un huevo entre las flores']),
];
