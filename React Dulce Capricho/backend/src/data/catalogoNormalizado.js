const categoriasCatalogo = [
  { nombre: 'Postres con fresa', descripcion: 'Postres preparados con fresas y chocolate.' },
  { nombre: 'Waffle', descripcion: 'Waffles en diferentes tamaños.' },
  { nombre: 'Creppe', descripcion: 'Creppes en diferentes tamaños.' },
  { nombre: 'Bebidas frías', descripcion: 'Bebidas refrescantes y mezclas frutales.' },
  { nombre: 'Café frío', descripcion: 'Frappés y bebidas de café frío.' },
  { nombre: 'Jugos en leche', descripcion: 'Jugos de fruta preparados en leche.' },
  { nombre: 'Malteadas', descripcion: 'Malteadas y bebidas cremosas.' },
  { nombre: 'Jugo natural', descripcion: 'Jugos naturales de fruta.' },
  { nombre: 'Helados', descripcion: 'Helados en diferentes sabores y tamaños.' },
  { nombre: 'Postres helados', descripcion: 'Granizados, cholados y raspados.' },
];

const tamanos = ['pequeño', 'mediano', 'grande'];

const familiasProductos = [
  ['Postres con fresa', 'Fresas con chocolate', [18000, 20000, 23000]],
  ['Postres con fresa', 'Fresas mágicas', [20000, 23000, 26000]],
  ['Postres con fresa', 'Fresas mágicas con helado', [15000, 20000, 25000]],
  ['Postres helados', 'Granizado maracuyá', [10000, 16000, 22000]],
  ['Postres helados', 'Granizado mango', [10000, 16000, 22000]],
  ['Postres helados', 'Granizado frutos rojos', [10000, 16000, 22000]],
  ['Bebidas frías', 'Sodificadas maracuyá', [15000, 17000, 19000]],
  ['Bebidas frías', 'Sodificadas mango', [15000, 17000, 19000]],
  ['Bebidas frías', 'Sodificadas frutos rojos', [15000, 17000, 19000]],
  ['Waffle', 'Waffle', [20000, 23000, 25000]],
  ['Creppe', 'Creppe', [20000, 24000, 28000]],
  ['Bebidas frías', 'Michelada', [14000, 16000, 18000]],
  ['Bebidas frías', 'Lulada', [13000, 15000, 17000]],
  ['Bebidas frías', 'Maracuyada', [13000, 15000, 17000]],
  ['Bebidas frías', 'Cerezada', [15000, 17000, 19000]],
  ['Bebidas frías', 'Limonada de coco', [13000, 15000, 17000]],
  ['Café frío', 'Frappé', [20000, 25000, 30000]],
  ['Jugos en leche', 'Jugo en leche mora', [15000, 17000, 19000]],
  ['Jugos en leche', 'Jugo en leche fresa', [15000, 17000, 19000]],
  ['Jugos en leche', 'Jugo en leche guanábana', [15000, 17000, 19000]],
  ['Jugos en leche', 'Jugo en leche lulo', [15000, 17000, 19000]],
  ['Jugo natural', 'Jugo natural mora', [12000, 14000, 16000]],
  ['Jugo natural', 'Jugo natural fresa', [12000, 14000, 16000]],
  ['Jugo natural', 'Jugo natural guanábana', [12000, 14000, 16000]],
  ['Jugo natural', 'Jugo natural lulo', [12000, 14000, 16000]],
  ['Malteadas', 'Malteada de fresa', [17000, 20000, 23000]],
  ['Malteadas', 'Malteada de vainilla', [17000, 20000, 23000]],
  ['Malteadas', 'Malteada de chocolate', [17000, 20000, 23000]],
  ['Malteadas', 'Malteada de chicle', [17000, 20000, 23000]],
  ['Bebidas frías', 'Maracumango', [15000, 16000, 17000]],
  ['Malteadas', 'Bananada', [15000, 16000, 17000]],
  ['Postres helados', 'Cholado', [15000, 17000, 18000]],
  ['Helados', 'Helado de fresa', [15000, 20000, 25000]],
  ['Helados', 'Helado de vainilla', [15000, 20000, 25000]],
  ['Helados', 'Helado de chocolate', [15000, 20000, 25000]],
  ['Helados', 'Helado de chicle', [15000, 20000, 25000]],
  ['Postres helados', 'Raspado', [11000, 14000, 16000]],
];

const productosCatalogo = familiasProductos.flatMap(([categoria, nombre, precios]) => (
  tamanos.map((tamano, index) => ({
    categoria: nombre === 'Granizado frutos rojos' && tamano === 'grande'
      ? 'Bebidas frías'
      : categoria,
    nombre: `${nombre} ${tamano}`,
    precio: precios[index],
    descripcion: `${nombre} en tamaño ${tamano}.`,
  }))
));

const toppingsCatalogo = [
  { nombre: 'Brownie', precio: 2500 },
  { nombre: 'Chispas de colores', precio: 1000 },
  { nombre: 'Crema Oreo', precio: 2000 },
  { nombre: 'Galleta de chocolate', precio: 1500 },
  { nombre: 'Arequipe', precio: 2000 },
  { nombre: 'Leche condensada', precio: 1500 },
  { nombre: 'Enrollado', precio: 1000 },
  { nombre: 'Fresa', precio: 2000 },
  { nombre: 'Chantilly', precio: 1500 },
  { nombre: 'Mango', precio: 2000 },
  { nombre: 'Nutella', precio: 2000 },
  { nombre: 'Oreo', precio: 1500 },
  { nombre: 'Banano', precio: 1500 },
  { nombre: 'Granola', precio: 1500 },
  { nombre: 'Coco rallado', precio: 1000 },
  { nombre: 'Nueces', precio: 1500 },
];

module.exports = { categoriasCatalogo, productosCatalogo, toppingsCatalogo };
