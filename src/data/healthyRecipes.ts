import type { ProductCategory } from '../types/market.ts';

export interface HealthyRecipe {
  title: string;
  prepTime: string;
  caloriesApprox: string;
  benefit: string;
  ingredients: string[];
  steps: string[];
}

export const HEALTHY_RECIPES_BY_PRODUCT: Record<string, HealthyRecipe[]> = {
  'aguacate-hass': [
    {
      title: 'Tostada integral con aguacate, huevo pochado y limón',
      prepTime: '10 min',
      caloriesApprox: '310 kcal',
      benefit: 'Grasas monoinsaturadas y fibra para saciedad prolongada',
      ingredients: [
        '1/2 aguacate Hass maduro',
        '1 rebanada de pan integral artesanal',
        '1 huevo campesino',
        'Gotas de limón Tahití y cilantro picado',
      ],
      steps: [
        'Tuesta el pan integral hasta que quede crujiente.',
        'Tritura el aguacate con un tenedor, limón y pizca de sal marina.',
        'Sirve sobre el pan y corona con el huevo pochado y cilantro fresco.',
      ],
    },
    {
      title: 'Ensalada fresca de aguacate, tomate chonto y pepino',
      prepTime: '8 min',
      caloriesApprox: '220 kcal',
      benefit: 'Potasio y antioxidantes sin aceites refinados',
      ingredients: [
        '1 aguacate Hass en cubos',
        '2 tomates chonto en gajos',
        '1/4 de cebolla cabezona en plumas',
        'Jugo de 1/2 limón y 1 cdta de aceite de oliva',
      ],
      steps: [
        'Mezcla el tomate y la cebolla suavemente en un tazón.',
        'Incorpora el aguacate al final para que conserve su forma.',
        'Adereza con limón, aceite de oliva y pimienta recién molida.',
      ],
    },
  ],
  'tomate-chonto': [
    {
      title: 'Hogao ligero de tomate chonto con cebolla junca',
      prepTime: '15 min',
      caloriesApprox: '95 kcal',
      benefit: 'Potencia la absorción de licopeno antioxidante al cocinarse',
      ingredients: [
        '3 tomates chonto maduros picados',
        '2 tallos de cebolla junca',
        '1 cdta de aceite de oliva o aguacate',
        '1 diente de ajo y comino suave',
      ],
      steps: [
        'Saltea la cebolla junca y el ajo a fuego medio con poco aceite.',
        'Agrega el tomate picado y cocina tapado 8 minutos hasta espesar.',
        'Úsalo sobre huevos, granos cocidos o patacón asado.',
      ],
    },
    {
      title: 'Sopa tibia de tomate chonto asado y albahaca',
      prepTime: '22 min',
      caloriesApprox: '140 kcal',
      benefit: 'Ligera, hidratante y rica en vitamina C',
      ingredients: [
        '4 tomates chonto partidos por la mitad',
        '1/2 cebolla cabezona y 1 diente de ajo',
        '1 taza de caldo vegetal bajo en sodio',
        'Hojas frescas de albahaca o cilantro',
      ],
      steps: [
        'Asa los tomates, cebolla y ajo en sartén o airfryer por 12 minutos.',
        'Licúa con el caldo caliente hasta obtener textura cremosa.',
        'Sirve con hojas frescas picadas y un toque de pimienta.',
      ],
    },
  ],
  'fresa-nacional': [
    {
      title: 'Parfait de yogur griego con fresas y avena tostada',
      prepTime: '5 min',
      caloriesApprox: '230 kcal',
      benefit: 'Vitamina C, probióticos y fibra sin azúcares añadidos',
      ingredients: [
        '6 fresas frescas lavadas y laminadas',
        '150 g de yogur griego natural sin azúcar',
        '3 cdas de avena en hojuelas',
        '1 cdta de semillas de chía o ajonjolí',
      ],
      steps: [
        'Tuesta brevemente la avena en sartén seca por 2 minutos.',
        'Arma capas en un vaso con yogur griego, fresas y avena.',
        'Finaliza con semillas de chía antes de servir.',
      ],
    },
    {
      title: 'Ensalada verde con fresas, queso fresco y nueces',
      prepTime: '8 min',
      caloriesApprox: '245 kcal',
      benefit: 'Antocianinas antioxidantes con proteína ligera',
      ingredients: [
        '1 taza de lechuga batavia troceada',
        '5 fresas en cuartos',
        '40 g de queso campesino bajo en sal',
        'Vinagreta de limón y 1 cdta de miel',
      ],
      steps: [
        'Dispón la lechuga bien seca como base del plato.',
        'Distribuye las fresas y cubos pequeños de queso campesino.',
        'Rocía la vinagreta cítrica justo al momento de comer.',
      ],
    },
  ],
  'mango-tommy': [
    {
      title: 'Ceviche tropical de mango, cebolla morada y cilantro',
      prepTime: '12 min',
      caloriesApprox: '165 kcal',
      benefit: 'Rico en betacarotenos, vitamina C y enzimas digestivas',
      ingredients: [
        '1 mango Tommy pintón en cubos pequeños',
        '1/4 de cebolla cabezona finamente picada',
        'Jugo de 2 limones Tahití',
        'Cilantro fresco y ají dulce opcional',
      ],
      steps: [
        'Enjuaga la cebolla picada en agua fría para suavizar su sabor.',
        'Mezcla el mango con la cebolla, el jugo de limón y cilantro.',
        'Refrigera 10 minutos para potenciar frescura y sirve frío.',
      ],
    },
    {
      title: 'Batido energético de mango, banano y jengibre',
      prepTime: '5 min',
      caloriesApprox: '190 kcal',
      benefit: 'Energía natural pre-entreno libre de azúcar refinada',
      ingredients: [
        '1 taza de pulpa de mango Tommy',
        '1/2 banano congelado o frío',
        '1 vaso de agua o bebida vegetal',
        '1 pizca de jengibre fresco rallado',
      ],
      steps: [
        'Coloca todos los ingredientes en la licuadora.',
        'Procesa 40 segundos hasta lograr textura homogénea.',
        'Sirve inmediatamente sin colar para aprovechar toda la fibra.',
      ],
    },
  ],
  'limon-tahiti': [
    {
      title: 'Agua mineralizada con limón Tahití, pepino y hierbabuena',
      prepTime: '4 min',
      caloriesApprox: '20 kcal',
      benefit: 'Hidratación alcalinizante y vitamina C sin calorías vacías',
      ingredients: [
        'Jugo de 1 limón Tahití fresco',
        '4 rodajas finas de pepino',
        '4 hojas de hierbabuena',
        '500 ml de agua fría',
      ],
      steps: [
        'Presiona suavemente la hierbabuena en el fondo de la jarra.',
        'Agrega el pepino, el jugo de limón y el agua fría.',
        'Deja reposar 5 minutos antes de servir.',
      ],
    },
    {
      title: 'Aderezo cítrico para ensaladas y granos',
      prepTime: '3 min',
      caloriesApprox: '85 kcal',
      benefit: 'Mejora la absorción del hierro de lentejas, fríjoles y hojas verdes',
      ingredients: [
        'Jugo de 2 limones Tahití',
        '2 cdas de aceite de oliva extra virgen',
        '1 cdta de mostaza antigua',
        'Pimienta negra y orégano',
      ],
      steps: [
        'Coloca todos los ingredientes en un frasco pequeño con tapa.',
        'Agita vigorosamente por 15 segundos hasta emulsionar.',
        'Conserva refrigerado hasta 5 días para tus comidas.',
      ],
    },
  ],
  'naranja-valencia': [
    {
      title: 'Bowl cítrico de naranja en gajos, zanahoria rallada y ajonjolí',
      prepTime: '10 min',
      caloriesApprox: '155 kcal',
      benefit: 'Aporte integral de fibra cítrica y vitamina C al comer la fruta entera',
      ingredients: [
        '1 naranja Valencia pelada a lo vivo en gajos',
        '1 zanahoria mediana rallada',
        '1 cda de ajonjolí tostado',
        'Gotas de limón y menta picada',
      ],
      steps: [
        'Corta los gajos de naranja recogiendo su jugo natural.',
        'Mezcla la zanahoria rallada con el jugo de la naranja.',
        'Corona con los gajos, menta y ajonjolí tostado.',
      ],
    },
    {
      title: 'Pollo o pescado sellado en reducción natural de naranja',
      prepTime: '18 min',
      caloriesApprox: '280 kcal',
      benefit: 'Salsa natural aromática sin salsas procesadas ni exceso de sodio',
      ingredients: [
        'Jugo de 2 naranjas Valencia + 1/2 cdta de ralladura',
        '150 g de pechuga o filete de pescado',
        '1 diente de ajo machacado',
        'Tomillo y pimienta negra',
      ],
      steps: [
        'Sella la proteína en sartén antiadherente 3 minutos por lado.',
        'Añade el jugo de naranja, ajo y tomillo a fuego medio.',
        'Deja reducir 4 minutos hasta glasear ligeramente y sirve.',
      ],
    },
  ],
  'mandarina-arrayana': [
    {
      title: 'Ensalada fresca de espinaca o lechuga con gajos de mandarina',
      prepTime: '7 min',
      caloriesApprox: '175 kcal',
      benefit: 'Vitamina C natural que potencia la vitalidad diaria',
      ingredients: [
        '2 mandarinas Arrayana en gajos sin semillas',
        '2 tazas de lechuga batavia troceada',
        '1/4 de aguacate en láminas',
        '1 cda de semillas de girasol o maní sin sal',
      ],
      steps: [
        'Coloca la lechuga lavada y escurrida en un plato hondo.',
        'Agrega los gajos de mandarina y láminas de aguacate.',
        'Espolvorea las semillas y añade unas gotas de limón.',
      ],
    },
    {
      title: 'Snack proteico de mandarina con queso fresco y canela',
      prepTime: '4 min',
      caloriesApprox: '160 kcal',
      benefit: 'Merienda equilibrada entre carbohidrato natural y proteína',
      ingredients: [
        '2 mandarinas Arrayana frescas',
        '50 g de queso cuajada o campesino fresco',
        '1 pizca de canela en polvo',
      ],
      steps: [
        'Pela las mandarinas y separa los gajos.',
        'Corta el queso fresco en cubos medianos.',
        'Sirve juntos con un toque suave de canela.',
      ],
    },
  ],
  'platano-harton': [
    {
      title: 'Monedas de plátano hartón pintón en airfryer u horno',
      prepTime: '18 min',
      caloriesApprox: '210 kcal',
      benefit: 'Almidón resistente y potasio sin frituras profundas',
      ingredients: [
        '1 plátano hartón verde o pintón',
        '1 cdta de aceite de oliva o aguacate',
        'Pizca de sal y ajo en polvo',
      ],
      steps: [
        'Corta el plátano en rodajas de 1,5 cm de grosor.',
        'Pincela ligeramente con aceite y pizca de sal.',
        'Hornea o lleva a airfryer a 190 °C por 14–16 minutos volteando a mitad.',
      ],
    },
    {
      title: 'Canoa de plátano maduro asado rellena de fríjol o queso',
      prepTime: '25 min',
      caloriesApprox: '310 kcal',
      benefit: 'Energía compleja combinada con proteína vegetal o láctea',
      ingredients: [
        '1 plátano hartón maduro entero con cáscara o pelado',
        '1/2 taza de fríjol cocido con hogao suave',
        '2 cdas de queso fresco rallado',
      ],
      steps: [
        'Asa el plátano al horno o airfryer a 180 °C durante 20 minutos.',
        'Haz un corte longitudinal en el centro sin partirlo por completo.',
        'Rellena con los fríjoles calientes y queso rallado.',
      ],
    },
  ],
  'lulo-castilla': [
    {
      title: 'Lulada saludable sin azúcar añadida',
      prepTime: '6 min',
      caloriesApprox: '75 kcal',
      benefit: 'Refrescante, alta en vitamina C y fibra de la fruta triturada',
      ingredients: [
        '2 lulos de Castilla maduros',
        'Jugo de 1/2 limón Tahití',
        'Hielo picado y agua fría',
        'Hojas de hierbabuena opcionales',
      ],
      steps: [
        'Pela los lulos y machaca la pulpa suavemente con un tenedor sin licuar.',
        'Mezcla con el jugo de limón, agua fría y abundante hielo.',
        'Sirve con cuchara para aprovechar la textura natural de la pulpa.',
      ],
    },
    {
      title: 'Vinagreta tropical de lulo para pescados y ensaladas',
      prepTime: '6 min',
      caloriesApprox: '110 kcal',
      benefit: 'Acidez natural aromática que reemplaza salsas cremosas pesadas',
      ingredients: [
        'Pulpa de 1 lulo maduro',
        '2 cdas de aceite de oliva',
        '1 cda de cilantro picado',
        'Pizca de sal y pimienta',
      ],
      steps: [
        'Bate la pulpa de lulo con el aceite de oliva y la sal.',
        'Integra el cilantro finamente picado.',
        'Sirve sobre filete de tilapia o ensalada de hojas verdes.',
      ],
    },
  ],
  'maracuya-huilense': [
    {
      title: 'Avena nocturna con pulpa de maracuyá y coco rallado',
      prepTime: '5 min',
      caloriesApprox: '260 kcal',
      benefit: 'Fibra soluble de la avena y antioxidantes del maracuyá',
      ingredients: [
        '4 cdas de avena en hojuelas',
        '1/2 taza de yogur natural o leche',
        'Pulpa de 1 maracuyá amarillo',
        '1 cdta de coco rallado sin azúcar',
      ],
      steps: [
        'Mezcla la avena con el yogur y deja reposar en nevera toda la noche.',
        'Al desayuno, agrega la pulpa fresca de maracuyá encima.',
        'Corona con coco rallado y semillas si deseas crocancia.',
      ],
    },
    {
      title: 'Infusión fría de maracuyá, piña y albahaca',
      prepTime: '5 min',
      caloriesApprox: '55 kcal',
      benefit: 'Hidratación rica en polifenoles sin bebidas azucaradas',
      ingredients: [
        'Pulpa de 1 maracuyá',
        '3 trozos pequeños de piña Oro Miel',
        '400 ml de agua con gas o natural',
        '2 hojas de albahaca fresca',
      ],
      steps: [
        'Machaca levemente la piña y la albahaca en un vaso alto.',
        'Añade la pulpa de maracuyá y hielo.',
        'Completa con agua fría y mezcla suavemente.',
      ],
    },
  ],
  'pina-oro-miel': [
    {
      title: 'Brochetas de piña Oro Miel asada con canela y limón',
      prepTime: '12 min',
      caloriesApprox: '125 kcal',
      benefit: 'Bromelina digestiva y dulzor natural caramelizado sin azúcar',
      ingredients: [
        '2 rodajas de piña Oro Miel en cubos grandes',
        '1/4 cdta de canela en polvo',
        'Ralladura de limón Tahití',
      ],
      steps: [
        'Arma brochetas con los cubos de piña fresca.',
        'Espolvorea canela y sella en plancha caliente 3 min por lado.',
        'Sirve tibias con ralladura fresca de limón.',
      ],
    },
    {
      title: 'Ensalada digestiva de piña, apio o pepino y cilantro',
      prepTime: '8 min',
      caloriesApprox: '115 kcal',
      benefit: 'Aporte enzimático ideal para acompañar carnes o pescados',
      ingredients: [
        '1 taza de piña picada en cubos',
        '1/2 pepino picado sin semillas',
        '1 cda de cilantro fresco y jugo de 1 limón',
      ],
      steps: [
        'Combina la piña fría con el pepino en un recipiente.',
        'Agrega el jugo de limón y el cilantro picado.',
        'Mezcla y sirve como guarnición fresca.',
      ],
    },
  ],
  'banano-uraba': [
    {
      title: 'Panqueques saludables de banano, huevo y avena',
      prepTime: '12 min',
      caloriesApprox: '270 kcal',
      benefit: 'Sin harinas refinadas ni azúcar añadida, rico en potasio',
      ingredients: [
        '1 banano maduro machacado',
        '1 huevo entero',
        '3 cdas de avena molida o en hojuelas',
        '1 pizca de canela',
      ],
      steps: [
        'Tritura el banano y bate con el huevo, la avena y canela.',
        'Cocina porciones pequeñas en sartén antiadherente a fuego bajo 2 min por lado.',
        'Acompaña con fruta fresca picada.',
      ],
    },
    {
      title: 'Helado cremoso instantáneo de banano y cacao puro',
      prepTime: '5 min',
      caloriesApprox: '165 kcal',
      benefit: 'Postre natural alto en magnesio y potasio',
      ingredients: [
        '1 banano en rodajas previamente congeladas',
        '1 cdta de cacao en polvo sin azúcar',
        '1 cda de yogur natural o leche',
      ],
      steps: [
        'Procesa las rodajas de banano congelado con el cacao y yogur.',
        'Licúa o tritura hasta lograr textura cremosa tipo helado.',
        'Sirve de inmediato.',
      ],
    },
  ],
  'cebolla-cabezona': [
    {
      title: 'Cebolla cabezona asada al romero para acompañar carnes',
      prepTime: '20 min',
      caloriesApprox: '95 kcal',
      benefit: 'Prebióticos naturales (inulina) y quercetina antioxidante',
      ingredients: [
        '2 cebollas cabezonas blancas en cuartos',
        '1 cdta de aceite de oliva',
        'Romero o tomillo y pimienta',
      ],
      steps: [
        'Dispón los gajos de cebolla en bandeja con aceite de oliva y hierbas.',
        'Asa a 190 °C por 18 minutos hasta dorar bordes.',
        'Sirve tibia junto a carnes magras o pollo.',
      ],
    },
    {
      title: 'Encurtido rápido de cebolla cabezona y limón',
      prepTime: '10 min',
      caloriesApprox: '45 kcal',
      benefit: 'Realza platos sin calorías extras ni sodio excesivo',
      ingredients: [
        '1 cebolla cabezona en plumas finas',
        'Jugo de 2 limones Tahití',
        '1 pizca de orégano y sal',
      ],
      steps: [
        'Pasa las plumas de cebolla por agua tibia 30 segundos y escurre.',
        'Marina en jugo de limón con orégano por 10 minutos.',
        'Guarda en frasco de vidrio refrigerado para toda la semana.',
      ],
    },
  ],
  'cebolla-junca': [
    {
      title: 'Tortilla esponjosa de claras y cebolla junca salteada',
      prepTime: '10 min',
      caloriesApprox: '195 kcal',
      benefit: 'Proteína limpia con aroma y micronutrientes del tallo verde',
      ingredients: [
        '2 huevos (o 1 huevo + 2 claras)',
        '2 tallos de cebolla junca picados fino',
        '1 cdta de aceite de oliva',
      ],
      steps: [
        'Saltea la cebolla junca 2 minutos en sartén caliente.',
        'Vierte los huevos batidos con pimienta y tapa a fuego bajo.',
        'Dobla cuando cuaje y sirve con tomate chonto fresco.',
      ],
    },
    {
      title: 'Caldo reconfortante de cebolla junca, cilantro y papa',
      prepTime: '18 min',
      caloriesApprox: '160 kcal',
      benefit: 'Ligero, digestivo y tradicional del hogar colombiano',
      ingredients: [
        '2 tallos de cebolla junca en trozos',
        '2 papas pastusas en rodajas',
        '1 ramito de cilantro fresco',
        '500 ml de agua o caldo ligero',
      ],
      steps: [
        'Hierve el agua con la cebolla junca y las papas por 14 minutos.',
        'Ajusta sal moderada al final de la cocción.',
        'Sirve caliente con abundante cilantro picado.',
      ],
    },
  ],
  'zanahoria-chantenay': [
    {
      title: 'Bastones de zanahoria Chantenay asados con comino',
      prepTime: '20 min',
      caloriesApprox: '110 kcal',
      benefit: 'Betacaroteno concentrado que protege visión y piel',
      ingredients: [
        '2 zanahorias Chantenay cortadas en bastones',
        '1 cdta de aceite de oliva',
        '1/4 cdta de comino y ajo en polvo',
      ],
      steps: [
        'Mezcla los bastones con el aceite y especias.',
        'Lleva a horno o airfryer a 195 °C durante 16–18 minutos.',
        'Sirve como snack o guarnición crujiente.',
      ],
    },
    {
      title: 'Crema ligera de zanahoria y ahuyama sin crema de leche',
      prepTime: '22 min',
      caloriesApprox: '150 kcal',
      benefit: 'Textura aterciopelada natural con alto contenido en vitamina A',
      ingredients: [
        '2 zanahorias en rodajas',
        '1 taza de ahuyama en cubos',
        '1/2 cebolla cabezona y 1 cdta de aceite de oliva',
        '2 tazas de agua o caldo vegetal',
      ],
      steps: [
        'Sofríe la cebolla 3 minutos y agrega zanahoria, ahuyama y caldo.',
        'Cocina tapado 15 minutos hasta que estén suaves.',
        'Licúa en caliente y sirve con semillas tostadas.',
      ],
    },
  ],
  'pimenton-rojo': [
    {
      title: 'Pimentón rojo asado relleno de lentejas y vegetales',
      prepTime: '25 min',
      caloriesApprox: '260 kcal',
      benefit: 'Triple aporte de vitamina C junto con hierro vegetal',
      ingredients: [
        '1 pimentón rojo partido por la mitad sin semillas',
        '1/2 taza de lentejas cocidas',
        '1 tomate chonto y cebolla picados',
      ],
      steps: [
        'Mezcla las lentejas con tomate y cebolla salteada.',
        'Rellena las mitades del pimentón.',
        'Hornea o lleva a airfryer a 180 °C por 15 minutos.',
      ],
    },
    {
      title: 'Fajitas salteadas de pimentón rojo, cebolla y pechuga',
      prepTime: '14 min',
      caloriesApprox: '275 kcal',
      benefit: 'Antioxidantes del pimentón y proteína magra de rápida cocción',
      ingredients: [
        '1 pimentón rojo en tiras',
        '1/2 cebolla en plumas',
        '150 g de pechuga de pollo en tiras',
        'Jugo de limón y orégano',
      ],
      steps: [
        'Saltea primero las tiras de pollo por 5 minutos.',
        'Añade el pimentón y la cebolla a fuego alto por 4 minutos para dejarlos crocantes.',
        'Finaliza con limón y orégano antes de servir.',
      ],
    },
  ],
  'papa-pastusa': [
    {
      title: 'Papa pastusa al vapor con perejil o cilantro y aceite de oliva',
      prepTime: '18 min',
      caloriesApprox: '165 kcal',
      benefit: 'Carbohidrato complejo saciante con bajo aporte graso',
      ingredients: [
        '2 papas pastusas medianas con cáscara bien lavada',
        '1 cdta de aceite de oliva',
        'Cilantro fresco picado y pizca de sal',
      ],
      steps: [
        'Cocina las papas al vapor o en agua por 15 minutos hasta estar tiernas.',
        'Pártelas en mitades conservando la piel por su fibra.',
        'Baña con aceite de oliva y cilantro picado.',
      ],
    },
    {
      title: 'Puré rústico de papa pastusa con brócoli al vapor',
      prepTime: '20 min',
      caloriesApprox: '190 kcal',
      benefit: 'Fibra extra y vitamina C sin mantequilla ni cremas pesadas',
      ingredients: [
        '2 papas pastusas peladas en cubos',
        '1 taza de floretes de brócoli',
        '2 cdas de leche o caldo caliente y ajo suave',
      ],
      steps: [
        'Hierve la papa 12 minutos y agrega el brócoli los últimos 4 minutos.',
        'Escurre y tritura suavemente dejando textura rústica.',
        'Integra el caldo o leche tibia y pimienta.',
      ],
    },
  ],
  'papa-criolla': [
    {
      title: 'Papas criollas crocantes al horno con romero',
      prepTime: '20 min',
      caloriesApprox: '180 kcal',
      benefit: 'Carotenoides naturales y energía limpia sin inmersión en aceite',
      ingredients: [
        '250 g de papa criolla lavada y entera',
        '1 cdta de aceite de oliva',
        'Romero seco, ajo en polvo y sal marina',
      ],
      steps: [
        'Seca bien las papas criollas y úntalas con aceite y especias.',
        'Hornea o lleva a airfryer a 190 °C durante 16–18 minutos.',
        'Aplástalas suavemente al servir para mayor crocancia.',
      ],
    },
    {
      title: 'Ajiaco ligero casero con papa criolla, pastusa y pechuga',
      prepTime: '28 min',
      caloriesApprox: '320 kcal',
      benefit: 'Versión equilibrada del clásico colombiano rica en proteína',
      ingredients: [
        '150 g de papa criolla para espesar naturalmente',
        '1 papa pastusa en láminas',
        '120 g de pechuga desmechada y mazorca en trozos',
        'Cilantro o guascas al gusto',
      ],
      steps: [
        'Cocina la pechuga con cebolla junca y retírala para desmechar.',
        'Hierve en el mismo caldo las papas y mazorca hasta que la criolla espese.',
        'Sirve con la pechuga desmechada y aguacate al lado.',
      ],
    },
  ],
  'yuca-llanera': [
    {
      title: 'Palitos de yuca cocida y dorada en airfryer',
      prepTime: '22 min',
      caloriesApprox: '220 kcal',
      benefit: 'Energía sin gluten ni exceso de grasa de fritura',
      ingredients: [
        '250 g de yuca fresca sin vena central',
        '1 cdta de aceite de oliva',
        'Pizca de sal y cilantro para servir',
      ],
      steps: [
        'Hierve la yuca 14 minutos hasta que ablande sin deshacerse.',
        'Corta en bastones, pincela con aceite y lleva a airfryer 8 minutos a 200 °C.',
        'Acompaña con guacamole o hogao ligero.',
      ],
    },
    {
      title: 'Sancocho limpio de yuca, plátano y pollo sin piel',
      prepTime: '30 min',
      caloriesApprox: '340 kcal',
      benefit: 'Plato completo con fibra, potasio y proteína magra',
      ingredients: [
        '150 g de yuca en trozos',
        '1/2 plátano hartón verde',
        '150 g de pollo sin piel',
        'Cebolla junca, zanahoria y cilantro',
      ],
      steps: [
        'Cocina el pollo sin piel con cebolla junca 10 minutos.',
        'Añade yuca, plátano y zanahoria por 18 minutos hasta ablandar.',
        'Finaliza con abundante cilantro fresco.',
      ],
    },
  ],
  'frijol-cargamanto': [
    {
      title: 'Fríjoles cargamanto caseros con zanahoria rallada',
      prepTime: '40 min',
      caloriesApprox: '295 kcal',
      benefit: 'Proteína vegetal, hierro y fibra que estabiliza la glucosa',
      ingredients: [
        '1 taza de fríjol cargamanto remojado desde la noche anterior',
        '1/2 zanahoria rallada para espesar sin tocino',
        'Tomate chonto y cebolla junca',
      ],
      steps: [
        'Cocina los fríjoles en olla a presión con la zanahoria por 25 minutos.',
        'Añade hogao ligero de tomate y cebolla.',
        'Sirve con arroz blanco en porción moderada y aguacate.',
      ],
    },
    {
      title: 'Ensalada tibia de fríjol cargamanto, pimentón y cilantro',
      prepTime: '10 min',
      caloriesApprox: '240 kcal',
      benefit: 'Combinación perfecta de legumbre + vitamina C para absorber hierro',
      ingredients: [
        '1 taza de fríjoles cargamanto cocidos y escurridos',
        '1/2 pimentón rojo en cubitos',
        'Jugo de 1 limón Tahití y cilantro picado',
      ],
      steps: [
        'Mezcla los fríjoles cocidos con el pimentón y cilantro.',
        'Adereza con limón Tahití y 1 cdta de aceite de oliva.',
        'Sirve como almuerzo rápido o cena nutritiva.',
      ],
    },
  ],
  'arroz-blanco': [
    {
      title: 'Arroz blanco suelto con zanahoria rallada y arveja verde',
      prepTime: '20 min',
      caloriesApprox: '235 kcal',
      benefit: 'Enriquece el grano tradicional con fibra, betacarotenos y proteína vegetal',
      ingredients: [
        '1/2 taza de arroz blanco lavado',
        '1/3 de taza de arveja verde fresca',
        '1/2 zanahoria rallada y 1 diente de ajo',
      ],
      steps: [
        'Nacara brevemente el arroz con ajo y zanahoria con apenas 1 cdta de aceite.',
        'Agrega 1 taza de agua caliente y las arvejas verdes.',
        'Tapa a fuego mínimo 15 minutos hasta que seque por completo.',
      ],
    },
    {
      title: 'Bowl balanceado de arroz frío/tibio, pollo y vegetales',
      prepTime: '12 min',
      caloriesApprox: '340 kcal',
      benefit: 'Porción controlada de carbohidrato con vegetales frescos y proteína',
      ingredients: [
        '1/2 taza de arroz blanco cocido',
        '120 g de pechuga a la plancha en tiras',
        '1 taza de lechuga, tomate chonto y aguacate',
      ],
      steps: [
        'Usa la mitad del plato para los vegetales frescos.',
        'Coloca un cuarto del plato con arroz y otro cuarto con pechuga.',
        'Adereza con limón y cilantro.',
      ],
    },
  ],
  'maiz-amarillo': [
    {
      title: 'Arepa casera de maíz amarillo trillado sin mantequilla',
      prepTime: '25 min',
      caloriesApprox: '190 kcal',
      benefit: 'Grano entero fuente de luteína antioxidante y energía sostenida',
      ingredients: [
        '1 taza de maíz amarillo cocido y molido',
        'Agua tibia necesaria para amasar',
        'Pizca de sal (opcional 1 cda de queso fresco)',
      ],
      steps: [
        'Amasa el maíz molido con agua tibia hasta obtener masa suave.',
        'Forma arepas medianas y ásalas en tiesto o sartén seca 5 min por lado.',
        'Rellena con huevo revuelto o aguacate.',
      ],
    },
    {
      title: 'Ensalada colorida de granos de maíz, tomate y cilantro',
      prepTime: '12 min',
      caloriesApprox: '175 kcal',
      benefit: 'Fibra insoluble y fitonutrientes para acompañar proteínas',
      ingredients: [
        '1 taza de maíz amarillo cocido desgranado',
        '1 tomate chonto en cubitos',
        '1/4 de pimentón rojo y jugo de limón',
      ],
      steps: [
        'Mezcla el maíz cocido con tomate y pimentón picados.',
        'Aliña con jugo de limón Tahití, cilantro y pimienta.',
        'Sirve fría o a temperatura ambiente.',
      ],
    },
  ],
  'guayaba-pera': [
    {
      title: 'Ensalada antioxidante de guayaba pera y naranja',
      prepTime: '6 min',
      caloriesApprox: '115 kcal',
      benefit: 'Superdosis natural de vitamina C, licopeno y fibra dietaria',
      ingredients: [
        '2 guayabas pera firmes en láminas',
        '1 naranja Valencia en gajos',
        'Hojas de menta fresca',
      ],
      steps: [
        'Lava y rebana las guayabas pera con su cáscara.',
        'Combina en plato con los gajos de naranja y su jugo.',
        'Decora con menta picada.',
      ],
    },
    {
      title: 'Batido espeso de guayaba pera con yogur natural',
      prepTime: '5 min',
      caloriesApprox: '155 kcal',
      benefit: 'Refuerzo inmunológico y saciedad con proteína láctea',
      ingredients: [
        '2 guayabas pera troceadas',
        '150 ml de yogur natural sin azúcar',
        '1/2 vaso de agua fría y pizca de canela',
      ],
      steps: [
        'Licúa las guayabas con el agua y pasa por colador grueso si deseas retirar semillas.',
        'Vuelve a licuar brevemente con el yogur y canela.',
        'Sirve bien frío.',
      ],
    },
  ],
  'papaya-maradol': [
    {
      title: 'Tazón matutino de papaya Maradol con limón y semillas de chía',
      prepTime: '4 min',
      caloriesApprox: '120 kcal',
      benefit: 'Papaína digestiva natural y vitamina C para iniciar el día',
      ingredients: [
        '1 taza de papaya Maradol en cubos',
        'Jugo de 1/2 limón Tahití',
        '1 cdta de semillas de chía o linaza',
      ],
      steps: [
        'Sirve la papaya fresca en un tazón.',
        'Exprime el limón por encima para potenciar sabor y frescura.',
        'Espolvorea las semillas de chía.',
      ],
    },
    {
      title: 'Smoothie digestivo de papaya, avena y jengibre',
      prepTime: '5 min',
      caloriesApprox: '165 kcal',
      benefit: 'Suave para el estómago y rico en fibra soluble',
      ingredients: [
        '1 taza de papaya Maradol madura',
        '2 cdas de avena en hojuelas',
        '1 vaso de agua fría y pizca de jengibre',
      ],
      steps: [
        'Licúa todos los ingredientes por 45 segundos.',
        'Ajusta consistencia con un poco más de agua si queda muy espeso.',
        'Consume recién preparado.',
      ],
    },
  ],
  'mora-castilla': [
    {
      title: 'Compota tibia de mora de Castilla sin azúcar para yogur o avena',
      prepTime: '10 min',
      caloriesApprox: '85 kcal',
      benefit: 'Altísimo poder antioxidante (antocianinas) y vitamina K',
      ingredients: [
        '1 taza de moras de Castilla lavadas',
        '2 cdas de agua',
        '1 astilla de canela o ralladura de naranja',
      ],
      steps: [
        'Cocina las moras a fuego bajo con el agua y canela durante 7 minutos.',
        'Aplasta ligeramente algunas moras para liberar su jugo natural.',
        'Sirve sobre yogur griego, avena o panqueques saludables.',
      ],
    },
    {
      title: 'Batido antioxidante de mora, banano y leche o bebida vegetal',
      prepTime: '5 min',
      caloriesApprox: '175 kcal',
      benefit: 'Endulzado naturalmente con banano, cero azúcar refinada',
      ingredients: [
        '1/2 taza de mora de Castilla',
        '1 banano maduro',
        '1 vaso de leche descremada o bebida de almendras',
      ],
      steps: [
        'Licúa primero la mora con un poco de líquido y cuela si prefieres sin pepas.',
        'Agrega el banano y el resto de la leche y procesa hasta espumar.',
        'Sirve de inmediato.',
      ],
    },
  ],
  'cilantro-fresco': [
    {
      title: 'Chimichurri verde fresco de cilantro, limón y ajo',
      prepTime: '5 min',
      caloriesApprox: '90 kcal',
      benefit: 'Vitamina K y clorofila antioxidante para realzar carnes y pescados',
      ingredients: [
        '1 manojo de cilantro fresco lavado y picado',
        '2 cdas de aceite de oliva',
        'Jugo de 1 limón Tahití y 1 diente de ajo rallado',
      ],
      steps: [
        'Pica finamente las hojas y tallos tiernos del cilantro.',
        'Mezcla en un frasco con aceite de oliva, limón, ajo y pizca de sal.',
        'Acompaña pescados a la plancha, yuca o carnes asadas.',
      ],
    },
    {
      title: 'Guacamole ligero con doble cilantro y tomate chonto',
      prepTime: '7 min',
      caloriesApprox: '165 kcal',
      benefit: 'Grasas saludables y micronutrientes frescos',
      ingredients: [
        '1 aguacate Hass',
        '3 cdas de cilantro fresco picado',
        '1/2 tomate chonto y cebolla junca picados',
        'Jugo de 1/2 limón',
      ],
      steps: [
        'Machaca ligeramente el aguacate dejando trozos.',
        'Incorpora el tomate, cebolla, abundante cilantro y limón.',
        'Sirve con palitos de zanahoria o arepa asada.',
      ],
    },
  ],
  'carne-res-lomo': [
    {
      title: 'Medallones de lomo de res a la plancha con chimichurri de cilantro',
      prepTime: '14 min',
      caloriesApprox: '290 kcal',
      benefit: 'Proteína de alto valor biológico, hierro hemínico y vitamina B12',
      ingredients: [
        '160 g de lomo de res limpio de grasa visible',
        '1 cda de chimichurri fresco de cilantro y limón',
        'Pimienta negra y 1 cdta de aceite de oliva',
      ],
      steps: [
        'Sazona el lomo con pimienta y sella en plancha bien caliente 3 min por lado.',
        'Deja reposar 3 minutos antes de cortar para conservar jugos.',
        'Sirve con chimichurri y ensalada verde.',
      ],
    },
    {
      title: 'Salteado rápido de lomo en tiras con brócoli y pimentón',
      prepTime: '15 min',
      caloriesApprox: '315 kcal',
      benefit: 'Combinación de hierro hemínico + vitamina C vegetal de alta absorción',
      ingredients: [
        '140 g de lomo de res en tiras delgadas',
        '1 taza de floretes de brócoli',
        '1/2 pimentón rojo en julianas y ajo',
      ],
      steps: [
        'Saltea las tiras de carne a fuego vivo por 3 minutos y reserva.',
        'Saltea el brócoli y pimentón con 2 cdas de agua 4 minutos.',
        'Reincorpora la carne, mezcla con ajo y sirve caliente.',
      ],
    },
  ],
  'carne-res-corriente': [
    {
      title: 'Ropa vieja saludable de sobrebarriga desmechada en hogao',
      prepTime: '35 min',
      caloriesApprox: '310 kcal',
      benefit: 'Rica en zinc, hierro y proteína sin frituras',
      ingredients: [
        '180 g de sobrebarriga cocida en olla a presión sin exceso de grasa',
        '2 tomates chonto y 2 tallos de cebolla junca',
        '1/2 pimentón rojo picado',
      ],
      steps: [
        'Desmecha la carne cocida retirando la capa gruesa de grasa.',
        'Prepara un guiso ligero con tomate, cebolla junca y pimentón.',
        'Integra la carne desmechada 5 minutos y sirve con papa al vapor.',
      ],
    },
    {
      title: 'Albóndigas magras al horno en salsa natural de tomate',
      prepTime: '25 min',
      caloriesApprox: '285 kcal',
      benefit: 'Cocción al horno sin aceite de fritura',
      ingredients: [
        '180 g de carne de res molida magra',
        '2 cdas de avena molida y 1 clara de huevo',
        'Cebolla picada y salsa casera de tomate chonto',
      ],
      steps: [
        'Mezcla la carne con avena, clara, cebolla y especias; forma bolitas.',
        'Hornea o lleva a airfryer a 190 °C por 12 minutos.',
        'Termina de cocinar 5 minutos dentro de la salsa de tomate casera.',
      ],
    },
  ],
  'carne-cerdo': [
    {
      title: 'Lomo de cerdo sellado al limón y hierbas con puré de ahuyama',
      prepTime: '20 min',
      caloriesApprox: '280 kcal',
      benefit: 'Corte magro rico en tiamina (vitamina B1) y proteína completa',
      ingredients: [
        '160 g de lomo de cerdo en medallones',
        'Jugo de 1 limón Tahití, ajo y orégano',
        '1 taza de puré de ahuyama cocida',
      ],
      steps: [
        'Marina el lomo 10 minutos con limón, ajo y orégano.',
        'Sella en sartén caliente 4 minutos por lado hasta cocer por completo.',
        'Acompaña con el puré tibio de ahuyama.',
      ],
    },
    {
      title: 'Brochetas de pierna de cerdo con piña Oro Miel y pimentón',
      prepTime: '18 min',
      caloriesApprox: '295 kcal',
      benefit: 'La bromelina de la piña suaviza la carne y favorece la digestión',
      ingredients: [
        '150 g de pierna de cerdo magra en cubos',
        '1/2 taza de piña en cubos',
        '1/2 pimentón rojo en cuadros',
      ],
      steps: [
        'Alterna carne, piña y pimentón en palitos de brocheta.',
        'Asa en plancha o parrilla 10–12 minutos girando todos los lados.',
        'Sirve con arroz con vegetales.',
      ],
    },
  ],
  'pollo-entero': [
    {
      title: 'Pollo asado al horno con limón, ajo y papas pastusas',
      prepTime: '45 min',
      caloriesApprox: '320 kcal',
      benefit: 'Proteína económica de alta digestibilidad sin piel añadida al servir',
      ingredients: [
        'Presas de pollo sin piel (o retirando piel al servir)',
        'Jugo de 1 limón, ajo machacado, tomillo y cebolla',
        '2 papas pastusas en cuñas',
      ],
      steps: [
        'Frota las presas con limón, ajo y tomillo.',
        'Hornea a 195 °C junto con las papas por 38–42 minutos.',
        'Sirve con ensalada fresca de lechuga y tomate.',
      ],
    },
    {
      title: 'Caldo nutritivo de pollo con zanahoria, cilantro y arracacha',
      prepTime: '32 min',
      caloriesApprox: '260 kcal',
      benefit: 'Reconfortante, hidratante y de fácil asimilación',
      ingredients: [
        '2 presas de pollo sin piel',
        '1 zanahoria y 1 arracacha en cubos',
        'Cebolla junca y cilantro fresco',
      ],
      steps: [
        'Cocina el pollo con cebolla junca 12 minutos y espuma la superficie.',
        'Agrega zanahoria y arracacha y cocina 15 minutos más.',
        'Sirve con abundante cilantro picado.',
      ],
    },
  ],
  'pechuga-pollo': [
    {
      title: 'Pechuga a la plancha en costra de limón, orégano y ajonjolí',
      prepTime: '14 min',
      caloriesApprox: '235 kcal',
      benefit: 'Altísima densidad proteica con mínimo contenido de grasa',
      ingredients: [
        '160 g de filete de pechuga de pollo',
        'Jugo de 1/2 limón, orégano y 1 cdta de ajonjolí',
        '1 cdta de aceite de oliva',
      ],
      steps: [
        'Sazona el filete con limón, orégano y pizca de sal.',
        'Cocina en plancha a fuego medio 4–5 minutos por lado sin resecar.',
        'Espolvorea ajonjolí y acompaña con brócoli al vapor.',
      ],
    },
    {
      title: 'Ensalada tibia de pechuga desmechada, aguacate y tomate',
      prepTime: '15 min',
      caloriesApprox: '295 kcal',
      benefit: 'Cena ligera alta en proteína, fibra y potasio',
      ingredients: [
        '140 g de pechuga cocida y desmechada',
        '1/2 aguacate Hass en cubos',
        '1 tomate chonto y 2 tazas de lechuga batavia',
      ],
      steps: [
        'Mezcla la lechuga con el tomate y la pechuga tibia.',
        'Agrega el aguacate y adereza con limón Tahití y pimienta.',
        'Sirve inmediatamente.',
      ],
    },
  ],
  'tilapia-roja': [
    {
      title: 'Tilapia roja al horno en papel aluminio con tomate y pimentón',
      prepTime: '20 min',
      caloriesApprox: '215 kcal',
      benefit: 'Cocción en su propio jugo (papillote) que preserva proteínas y selenio',
      ingredients: [
        '1 filete o mojarra limpia de tilapia roja',
        '1 tomate chonto y 1/2 pimentón en rodajas',
        'Jugo de 1 limón y cilantro fresco',
      ],
      steps: [
        'Coloca la tilapia sobre papel aluminio o papel para hornear.',
        'Cubre con rodajas de tomate, pimentón, limón y cilantro; cierra el paquete.',
        'Hornea a 190 °C por 16 minutos y sirve con arroz blanco.',
      ],
    },
    {
      title: 'Filete de tilapia sellado al ajo y limón con ensalada verde',
      prepTime: '12 min',
      caloriesApprox: '210 kcal',
      benefit: 'Rápida preparación, bajo en calorías y libre de frituras',
      ingredients: [
        '160 g de filete de tilapia',
        '1 diente de ajo laminado y jugo de limón',
        '1 cdta de aceite de oliva',
      ],
      steps: [
        'Seca bien el filete con toalla de papel y salpimenta.',
        'Sella en sartén antiadherente 3 minutos por lado con ajo.',
        'Retira del fuego, rocía limón fresco y sirve.',
      ],
    },
  ],
  'trucha-arcoiris': [
    {
      title: 'Trucha arcoíris al horno con almendras o ajonjolí y limón',
      prepTime: '18 min',
      caloriesApprox: '265 kcal',
      benefit: 'Fuente superior de Omega-3, vitamina D y vitamina B12',
      ingredients: [
        '1 trucha arcoíris abierta tipo mariposa',
        'Jugo de 1 limón y 1 cda de almendras laminadas o ajonjolí',
        'Perejil o cilantro picado',
      ],
      steps: [
        'Precalienta horno o airfryer a 190 °C.',
        'Baña la trucha con limón y esparce las almendras encima.',
        'Hornea 12–14 minutos y sirve con papa al vapor.',
      ],
    },
    {
      title: 'Trucha a la plancha con vegetales salteados al cilantro',
      prepTime: '14 min',
      caloriesApprox: '250 kcal',
      benefit: 'Ácidos grasos cardiosaludables y micronutrientes frescos',
      ingredients: [
        '1 filete de trucha arcoíris',
        '1 taza de zanahoria y brócoli en trozos pequeños',
        'Cilantro fresco y limón',
      ],
      steps: [
        'Cocina la trucha empezando por el lado de la piel 4 minutos.',
        'Voltea 2 minutos más hasta que esté jugosa.',
        'Acompaña con los vegetales salteados y limón.',
      ],
    },
  ],
  'cachama-blanca': [
    {
      title: 'Cachama asada al horno con cebolla junca y limón',
      prepTime: '22 min',
      caloriesApprox: '245 kcal',
      benefit: 'Proteína de río con grasas insaturadas beneficiosas',
      ingredients: [
        '1 posta o filete de cachama blanca',
        '2 tallos de cebolla junca picados',
        'Jugo de 1 limón Tahití y cilantro',
      ],
      steps: [
        'Sazona la cachama con limón, ajo y cebolla junca.',
        'Asa en horno o sartén tapada a fuego medio por 15 minutos.',
        'Sirve con plátano asado o yuca cocida.',
      ],
    },
    {
      title: 'Viudo ligero de cachama con yuca y plátano pintón',
      prepTime: '25 min',
      caloriesApprox: '330 kcal',
      benefit: 'Receta tradicional al vapor/hervor sin frituras',
      ingredients: [
        '180 g de cachama en postas',
        '100 g de yuca y 1/2 plátano pintón en trozos',
        'Tomate chonto, cebolla junca y cilantro',
      ],
      steps: [
        'Cocina primero la yuca y el plátano con tomate y cebolla en poco caldo 12 min.',
        'Coloca las postas de cachama encima y tapa 10 minutos a fuego bajo.',
        'Corona con cilantro fresco antes de servir.',
      ],
    },
  ],
  'bagre-rayado': [
    {
      title: 'Posta de bagre sudado en tomate chonto y pimentón',
      prepTime: '22 min',
      caloriesApprox: '260 kcal',
      benefit: 'Bajo en calorías, alto en selenio, potasio y vitamina B12',
      ingredients: [
        '1 posta de bagre rayado',
        '2 tomates chonto y 1/2 pimentón picados',
        '1 tallo de cebolla junca y cilantro',
      ],
      steps: [
        'Prepara un guiso suave con tomate, pimentón y cebolla por 6 minutos.',
        'Sumerge suavemente la posta de bagre, tapa y cocina 10–12 minutos.',
        'Sirve con arroz con zanahoria y aguacate.',
      ],
    },
    {
      title: 'Filete de bagre a la plancha con chimichurri cítrico',
      prepTime: '12 min',
      caloriesApprox: '225 kcal',
      benefit: 'Proteína magra de rápida absorción ideal para la cena',
      ingredients: [
        '160 g de filete de bagre rayado',
        'Jugo de 1 limón, cilantro picado y ajo',
        '1 cdta de aceite de oliva',
      ],
      steps: [
        'Sella el filete en plancha antiadherente 4 minutos por lado.',
        'Mezcla limón, cilantro y ajo aparte.',
        'Baña el pescado caliente con el aderezo y sirve con ensalada.',
      ],
    },
  ],
  'lechuga-batavia': [
    {
      title: 'Tacos frescos de hojas de lechuga batavia con pollo o lentejas',
      prepTime: '10 min',
      caloriesApprox: '215 kcal',
      benefit: 'Sustituye tortillas refinadas por hojas crocantes hidratantes',
      ingredients: [
        '4 hojas grandes y enteras de lechuga batavia lavadas',
        '120 g de pechuga desmechada o lentejas guisadas',
        'Tomate chonto en cubitos y aguacate',
      ],
      steps: [
        'Seca bien las hojas enteras de lechuga para usarlas como canoas.',
        'Rellena con la proteína, tomate y cubitos de aguacate.',
        'Añade unas gotas de limón Tahití y disfruta al instante.',
      ],
    },
    {
      title: 'Ensalada crujiente de batavia, zanahoria y mandarina',
      prepTime: '7 min',
      caloriesApprox: '140 kcal',
      benefit: 'Hidratación, vitamina K y frescura en cada bocado',
      ingredients: [
        '2 tazas de lechuga batavia troceada a mano',
        '1/2 zanahoria rallada',
        '1 mandarina en gajos y 1 cdta de aceite de oliva',
      ],
      steps: [
        'Combina la lechuga fría con la zanahoria y mandarina.',
        'Aliña suavemente con aceite de oliva y limón.',
        'Sirve como entrada o acompañante.',
      ],
    },
  ],
  'brocoli-fresco': [
    {
      title: 'Brócoli al vapor con limón, ajo tostado y ajonjolí',
      prepTime: '9 min',
      caloriesApprox: '95 kcal',
      benefit: 'Preserva el sulforafano y vitamina C con cocción breve',
      ingredients: [
        '2 tazas de floretes de brócoli',
        '1 diente de ajo laminado y 1 cdta de aceite de oliva',
        'Jugo de 1/2 limón y 1 cdta de ajonjolí',
      ],
      steps: [
        'Cocina el brócoli al vapor solo 4 minutos hasta quedar verde brillante y al dente.',
        'Dora suavemente el ajo en aceite de oliva sin quemarlo.',
        'Mezcla con el brócoli, limón y ajonjolí.',
      ],
    },
    {
      title: 'Arroz o tortitas horneadas de brócoli, huevo y queso fresco',
      prepTime: '18 min',
      caloriesApprox: '220 kcal',
      benefit: 'Forma práctica y deliciosa de sumar crucíferas a toda la familia',
      ingredients: [
        '1 taza de brócoli finamente picado (cocido 3 min)',
        '2 huevos batidos',
        '3 cdas de queso fresco rallado y 2 cdas de avena',
      ],
      steps: [
        'Mezcla el brócoli picado con huevo, queso y avena.',
        'Forma medallones y cocina en sartén o airfryer 8 minutos a 185 °C.',
        'Sirve con salsa de yogur y cilantro.',
      ],
    },
  ],
  'ahuyama-zapallo': [
    {
      title: 'Cubos de ahuyama asada con canela o romero',
      prepTime: '22 min',
      caloriesApprox: '115 kcal',
      benefit: 'Altísima densidad de betacarotenos y fibra saciante con pocas calorías',
      ingredients: [
        '250 g de ahuyama en cubos medianos',
        '1 cdta de aceite de oliva',
        'Romero o pizca de canela y pimienta',
      ],
      steps: [
        'Mezcla los cubos de ahuyama con aceite y especias.',
        'Asa en horno o airfryer a 195 °C durante 18 minutos.',
        'Sirve como guarnición dulce-salada.',
      ],
    },
    {
      title: 'Crema casera de ahuyama con jengibre y semillas de calabaza',
      prepTime: '20 min',
      caloriesApprox: '155 kcal',
      benefit: 'Reconfortante, ligera y rica en vitamina A y potasio',
      ingredients: [
        '300 g de ahuyama en trozos',
        '1/2 cebolla cabezona y 1/2 cdta de jengibre',
        '2 tazas de agua o caldo vegetal',
      ],
      steps: [
        'Cocina la ahuyama, cebolla y jengibre en el caldo por 15 minutos.',
        'Licúa en caliente hasta lograr crema suave.',
        'Sirve con cilantro o semillas tostadas.',
      ],
    },
  ],
  'granadilla-huila': [
    {
      title: 'Pudín de chía con pulpa fresca de granadilla',
      prepTime: '5 min',
      caloriesApprox: '175 kcal',
      benefit: 'Doble fibra suave que favorece el tránsito intestinal',
      ingredients: [
        '2 cdas de semillas de chía',
        '150 ml de leche o bebida vegetal',
        'Pulpa de 2 granadillas del Huila',
      ],
      steps: [
        'Hidrata la chía en la leche durante 20 minutos o toda la noche.',
        'Sirve en vaso y cubre con la pulpa fresca de granadilla.',
        'Disfruta como desayuno o merienda ligera.',
      ],
    },
    {
      title: 'Bowl refrescante de granadilla, papaya y yogur natural',
      prepTime: '5 min',
      caloriesApprox: '165 kcal',
      benefit: 'Vitamina C, minerales y probióticos sin edulcorantes artificiales',
      ingredients: [
        'Pulpa de 2 granadillas',
        '1/2 taza de papaya en cubos',
        '1/2 taza de yogur natural sin azúcar',
      ],
      steps: [
        'Coloca la papaya y el yogur en un tazón frío.',
        'Corona con la pulpa de granadilla para dar textura y dulzor natural.',
        'Consume de inmediato.',
      ],
    },
  ],
  'uchuva-exportacion': [
    {
      title: 'Ensalada tibia de pollo o queso con uchuvas doradas',
      prepTime: '10 min',
      caloriesApprox: '220 kcal',
      benefit: 'Contraste agridulce natural rico en vitamina A, C y polifenoles',
      ingredients: [
        '12 uchuvas doradas sin capacho partidas por la mitad',
        '2 tazas de lechuga batavia',
        '50 g de queso fresco o 100 g de pechuga asada',
      ],
      steps: [
        'Lava muy bien las uchuvas y pártelas a la mitad.',
        'Combina con la lechuga y el queso o pechuga.',
        'Adereza con aceite de oliva y gotas de limón.',
      ],
    },
    {
      title: 'Salsa natural de uchuva para acompañar lomo de cerdo o pescado',
      prepTime: '12 min',
      caloriesApprox: '95 kcal',
      benefit: 'Salsa frutal sin azúcar refinada ni espesantes artificiales',
      ingredients: [
        '1 taza de uchuvas sin capacho',
        '1/4 taza de agua o jugo de naranja',
        '1 pizca de jengibre o pimienta',
      ],
      steps: [
        'Cocina las uchuvas con el agua a fuego medio por 8 minutos hasta reventar.',
        'Machaca levemente dejando textura rústica.',
        'Sirve tibia sobre carnes magras o pescados.',
      ],
    },
  ],
  'arracacha-amarilla': [
    {
      title: 'Puré suave de arracacha amarilla con cilantro y aceite de oliva',
      prepTime: '20 min',
      caloriesApprox: '175 kcal',
      benefit: 'Almidón de altísima digestibilidad, ideal para niños y estómagos sensibles',
      ingredients: [
        '250 g de arracacha amarilla pelada en rodajas',
        '1 cdta de aceite de oliva y 2 cdas de caldo tibio',
        'Cilantro fresco picado',
      ],
      steps: [
        'Cocina la arracacha en agua o al vapor por 14–16 minutos hasta ablandar.',
        'Tritura con aceite de oliva y el caldo tibio.',
        'Termina con cilantro fresco.',
      ],
    },
    {
      title: 'Chips horneados de arracacha en láminas finas',
      prepTime: '18 min',
      caloriesApprox: '150 kcal',
      benefit: 'Alternativa crocante natural frente a pasabocas ultraprocesados',
      ingredients: [
        '1 arracacha amarilla cortada en láminas finas',
        '1 cdta de aceite de aguacate u oliva',
        'Pizca de sal y páprika',
      ],
      steps: [
        'Seca las láminas de arracacha con papel de cocina.',
        'Unta suavemente con aceite y especias.',
        'Hornea o lleva a airfryer a 180 °C por 12 minutos cuidando que no se quemen.',
      ],
    },
  ],
  'lenteja-importada': [
    {
      title: 'Guiso casero de lentejas con zanahoria, tomate y cilantro',
      prepTime: '28 min',
      caloriesApprox: '275 kcal',
      benefit: 'Proteína vegetal, ácido fólico y hierro de fácil preparación sin remojo largo',
      ingredients: [
        '1/2 taza de lentejas lavadas',
        '1/2 zanahoria en cubos pequeños',
        '1 tomate chonto y 1 tallo de cebolla junca',
      ],
      steps: [
        'Cocina las lentejas con zanahoria y 2 tazas de agua por 20 minutos.',
        'Agrega tomate y cebolla picados los últimos 6 minutos.',
        'Sirve con gotas de limón para maximizar absorción del hierro.',
      ],
    },
    {
      title: 'Hamburguesas caseras de lentejas y avena al sartén',
      prepTime: '22 min',
      caloriesApprox: '255 kcal',
      benefit: 'Fuente saciante de fibra y proteína libre de grasas saturadas',
      ingredients: [
        '1 taza de lentejas cocidas y bien escurridas',
        '3 cdas de avena en hojuelas',
        'Cebolla junca picada, ajo y comino',
      ],
      steps: [
        'Tritura las lentejas con un tenedor dejando algo de textura.',
        'Mezcla con la avena, cebolla y especias hasta formar tortitas firmes.',
        'Dora 4 minutos por lado en sartén antiadherente.',
      ],
    },
  ],
  'arveja-verde': [
    {
      title: 'Arvejas verdes frescas salteadas con cebolla junca y huevo',
      prepTime: '12 min',
      caloriesApprox: '225 kcal',
      benefit: 'Proteína vegetal combinada, luteína y vitamina C',
      ingredients: [
        '1 taza de arveja verde desgranada fresca',
        '1 tallo de cebolla junca picado',
        '2 huevos batidos',
      ],
      steps: [
        'Blanquea las arvejas en agua hirviendo 4 minutos y escurre.',
        'Saltea con cebolla junca 2 minutos y agrega los huevos.',
        'Revuelve suavemente hasta cuajar y sirve.',
      ],
    },
    {
      title: 'Hummus o crema untable verde de arveja y cilantro',
      prepTime: '10 min',
      caloriesApprox: '140 kcal',
      benefit: 'Untable ligero rico en fibra para sándwiches o vegetales',
      ingredients: [
        '1 taza de arveja verde cocida',
        'Jugo de 1 limón y 1 cda de aceite de oliva',
        'Cilantro fresco y 1 diente de ajo pequeño',
      ],
      steps: [
        'Procesa todos los ingredientes con 2 cdas de agua hasta hacer puré suave.',
        'Ajusta limón y sal al gusto.',
        'Sirve con pan integral o bastones de zanahoria.',
      ],
    },
  ],
  'pernil-pollo': [
    {
      title: 'Pernil de pollo sin piel horneado con cebolla y ahuyama',
      prepTime: '35 min',
      caloriesApprox: '285 kcal',
      benefit: 'Jugoso, rico en zinc y niacina con menos grasa al retirar la piel',
      ingredients: [
        '2 perniles de pollo sin piel',
        '1 taza de ahuyama y 1/2 cebolla en cubos',
        'Ajo, limón y orégano',
      ],
      steps: [
        'Adoba los perniles con ajo, limón y orégano.',
        'Hornea junto a la ahuyama y cebolla a 190 °C durante 30 minutos.',
        'Sirve con ensalada verde.',
      ],
    },
    {
      title: 'Sudado casero de pernil de pollo con papa criolla y tomate',
      prepTime: '28 min',
      caloriesApprox: '325 kcal',
      benefit: 'Plato hogareño completo en una sola olla con bajo aceite',
      ingredients: [
        '2 perniles sin piel',
        '4 papas criollas y 2 tomates chonto picados',
        'Cebolla junca y cilantro',
      ],
      steps: [
        'Sofríe levemente cebolla y tomate en olla tapada 4 minutos.',
        'Agrega los perniles y cocina 15 minutos con 1/2 taza de agua.',
        'Añade las papas criollas 10 minutos más y sirve con cilantro.',
      ],
    },
  ],
  'robalo-fresco': [
    {
      title: 'Róbalo fresco al vapor con jengibre, cebolla junca y limón',
      prepTime: '15 min',
      caloriesApprox: '205 kcal',
      benefit: 'Pescado blanco premium rico en selenio, B12 y proteína magra',
      ingredients: [
        '1 filete o posta de róbalo blanco',
        '1 tallo de cebolla junca en tiras finas',
        '1/2 cdta de jengibre rallado y jugo de limón',
      ],
      steps: [
        'Coloca el róbalo en vaporera o sartén con tapa sobre cama de cebolla.',
        'Esparce el jengibre y cocina al vapor 8–10 minutos hasta que lasque fácil.',
        'Rocía limón fresco al servir.',
      ],
    },
    {
      title: 'Ceviche ligero de róbalo con mango pintón y cilantro',
      prepTime: '18 min',
      caloriesApprox: '215 kcal',
      benefit: 'Fresco, bajo en grasa y alto en antioxidantes naturales',
      ingredients: [
        '150 g de róbalo fresquísimo en cubos pequeños',
        'Jugo de 3 limones Tahití',
        '1/2 mango pintón en cubitos, cebolla morada y cilantro',
      ],
      steps: [
        'Marina los cubos de róbalo bien fríos en jugo de limón por 15 minutos refrigerado.',
        'Agrega cebolla lavada, mango y cilantro fresco.',
        'Sirve frío acompañado de patacón asado.',
      ],
    },
  ],
  'patilla-sandia': [
    {
      title: 'Ensalada refrescante de patilla, queso campesino y menta',
      prepTime: '6 min',
      caloriesApprox: '145 kcal',
      benefit: 'Hidratación alta con licopeno y balance proteico del queso fresco',
      ingredients: [
        '2 tazas de patilla fría en cubos sin semillas',
        '60 g de queso campesino en cubitos',
        'Hojas de menta o hierbabuena y jugo de 1/2 limón',
      ],
      steps: [
        'Combina la patilla bien fría con el queso campesino en un tazón.',
        'Agrega menta fresca troceada con la mano y gotas de limón.',
        'Sirve al instante sin añadir azúcar.',
      ],
    },
    {
      title: 'Granizado natural de patilla y limón sin azúcar',
      prepTime: '5 min',
      caloriesApprox: '65 kcal',
      benefit: 'Bebida post-ejercicio rica en agua mineralizada y citrulina',
      ingredients: [
        '2 tazas de patilla congelada en trozos',
        'Jugo de 1 limón Tahití',
        '1/4 taza de agua fría',
      ],
      steps: [
        'Licúa la patilla congelada con el limón y el agua hasta textura granizada.',
        'Sirve de inmediato en vaso frío.',
      ],
    },
  ],
  'guanabana-comun': [
    {
      title: 'Sorbete natural cremoso de guanábana con leche o yogur',
      prepTime: '6 min',
      caloriesApprox: '155 kcal',
      benefit: 'Fibra soluble, vitamina C y calcio sin jarabes añadidos',
      ingredients: [
        '1 taza de pulpa limpia de guanábana sin semillas',
        '1/2 taza de yogur griego natural o leche fría',
        'Pizca de canela y hielo al gusto',
      ],
      steps: [
        'Licúa la pulpa con el yogur y hielo hasta lograr textura cremosa.',
        'Sirve espolvoreado con canela.',
      ],
    },
    {
      title: 'Batido tropical de guanábana, piña y chía',
      prepTime: '5 min',
      caloriesApprox: '130 kcal',
      benefit: 'Digestivo natural y alto aporte antioxidante',
      ingredients: [
        '1/2 taza de pulpa de guanábana',
        '1/2 taza de piña oro miel',
        '1 cdta de semillas de chía y 1 vaso de agua',
      ],
      steps: [
        'Procesa la guanábana, la piña y el agua durante 40 segundos.',
        'Mezcla las semillas de chía al servir.',
      ],
    },
  ],
  'melon-cantalupo': [
    {
      title: 'Copas de melón cantalupo con cuajada fresca y nueces',
      prepTime: '6 min',
      caloriesApprox: '175 kcal',
      benefit: 'Betacarotenos antioxidantes y proteína láctea de baja sal',
      ingredients: [
        '1 taza de melón cantalupo en bolitas o cubos',
        '70 g de cuajada fresca desmenuzada',
        '1 cda de nueces o almendras picadas',
      ],
      steps: [
        'Sirve el melón frío con la cuajada por encima.',
        'Corona con las nueces picadas.',
      ],
    },
    {
      title: 'Agua fresca de melón, pepino y limón',
      prepTime: '5 min',
      caloriesApprox: '60 kcal',
      benefit: 'Bebida ultra ligera rica en vitamina A y potasio',
      ingredients: [
        '1 taza de melón cantalupo',
        '1/2 pepino cohombro pelado',
        'Jugo de 1 limón y 1 vaso de agua fría',
      ],
      steps: [
        'Licúa todos los ingredientes hasta obtener mezcla homogénea.',
        'Sirve con hielo sin colar para aprovechar la fibra.',
      ],
    },
  ],
  'tomate-de-arbol': [
    {
      title: 'Jugo antioxidante de tomate de árbol con zanahoria y naranja',
      prepTime: '6 min',
      caloriesApprox: '95 kcal',
      benefit: 'Doble dosis de vitamina C y provitamina A sin azúcar refinada',
      ingredients: [
        '2 tomates de árbol pelados',
        '1/2 zanahoria pequeña en láminas',
        'Jugo de 2 naranjas Valencia y 1/2 vaso de agua',
      ],
      steps: [
        'Retira la piel del tomate de árbol pasándolo 30 segundos por agua caliente.',
        'Licúa con el jugo de naranja, zanahoria y agua; cuela si deseas.',
      ],
    },
    {
      title: 'Salsa casera de tomate de árbol asado para pollo o pescado',
      prepTime: '12 min',
      caloriesApprox: '70 kcal',
      benefit: 'Reemplaza salsas comerciales azucaradas con fruta fresca',
      ingredients: [
        '3 tomates de árbol pelados',
        '1 diente de ajo y 1/4 de cebolla cabezona',
        '1 cdta de aceite de oliva y pizca de sal',
      ],
      steps: [
        'Sofríe brevemente cebolla y ajo en aceite de oliva.',
        'Licúa con los tomates de árbol y cocina a fuego lento 6 minutos hasta espesar.',
      ],
    },
  ],
  'manzana-roja': [
    {
      title: 'Manzana roja salteada con canela sobre avena tibia',
      prepTime: '10 min',
      caloriesApprox: '220 kcal',
      benefit: 'Pectina prebiótica y beta-glucanos para energía sostenida',
      ingredients: [
        '1 manzana roja con cáscara en cubos',
        '1/2 taza de avena en hojuelas',
        'Canela en polvo y 1 taza de agua o leche',
      ],
      steps: [
        'Saltea la manzana con canela y 2 cdas de agua 4 minutos hasta ablandar.',
        'Cocina la avena aparte y sirve coronada con la manzana tibia.',
      ],
    },
    {
      title: 'Ensalada crujiente de manzana, espinaca y aguacate',
      prepTime: '7 min',
      caloriesApprox: '195 kcal',
      benefit: 'Fibra, ácido fólico y grasas monoinsaturadas',
      ingredients: [
        '1/2 manzana roja en láminas delgadas',
        '2 tazas de espinaca fresca',
        '1/4 de aguacate Hass y jugo de limón',
      ],
      steps: [
        'Mezcla la espinaca lavada con las láminas de manzana.',
        'Añade el aguacate en cubos y adereza con limón.',
      ],
    },
  ],
  'pitahaya-amarilla': [
    {
      title: 'Bowl digestivo de pitahaya amarilla con yogur y avena',
      prepTime: '5 min',
      caloriesApprox: '185 kcal',
      benefit: 'Fibra prebiótica natural que regula el tránsito intestinal',
      ingredients: [
        '1 pitahaya amarilla abierta a la mitad',
        '120 ml de yogur natural sin azúcar',
        '2 cdas de avena en hojuelas',
      ],
      steps: [
        'Extrae la pulpa con cuchara en trozos.',
        'Sirve sobre yogur natural con avena por encima.',
      ],
    },
    {
      title: 'Ensalada tropical de pitahaya, mango y limón',
      prepTime: '6 min',
      caloriesApprox: '125 kcal',
      benefit: 'Rica en vitamina C y enzimas digestivas',
      ingredients: [
        '1 pitahaya amarilla en cubos',
        '1/2 mango maduro en cubos',
        'Ralladura y jugo de 1/2 limón Tahití',
      ],
      steps: [
        'Mezcla ambas frutas frías con suavidad.',
        'Perfuma con ralladura y gotas de limón antes de servir.',
      ],
    },
  ],
  'ajo-rosado': [
    {
      title: 'Aceite aromático casero de ajo asado y hierbas',
      prepTime: '20 min',
      caloriesApprox: '85 kcal',
      benefit: 'Alicina suave sin acidez para realzar vegetales al vapor',
      ingredients: [
        '1 cabeza de ajo rosado entera',
        '2 cdas de aceite de oliva extra virgen',
        'Romero o cilantro seco y pizca de sal',
      ],
      steps: [
        'Corta la punta superior de la cabeza de ajo, rocía 1 cdta de aceite y asa 18 min en airfryer o horno.',
        'Exprime los dientes dulces y tritura con el resto del aceite.',
      ],
    },
    {
      title: 'Sopa ligera de ajo, zanahoria y cilantro',
      prepTime: '18 min',
      caloriesApprox: '140 kcal',
      benefit: 'Reconfortante, rica en compuestos sulfurados protectores',
      ingredients: [
        '4 dientes de ajo rosado laminados',
        '1 zanahoria rallada y 1 papa sabanera en cubos',
        '2 tazas de caldo casero bajo en sal y cilantro',
      ],
      steps: [
        'Dora suavemente el ajo con la zanahoria 2 minutos sin quemar.',
        'Agrega el caldo y la papa, cocina 12 min y termina con cilantro fresco.',
      ],
    },
  ],
  'espinaca-fresca': [
    {
      title: 'Omelette verde de espinaca fresca y queso campesino',
      prepTime: '8 min',
      caloriesApprox: '245 kcal',
      benefit: 'Hierro vegetal, folato y proteína completa de huevo',
      ingredients: [
        '1 taza grande de espinaca fresca picada',
        '2 huevos rojos AA',
        '30 g de queso campesino desmenuzado',
      ],
      steps: [
        'Saltea la espinaca 1 minuto en sartén antiadherente hasta reducir volumen.',
        'Vierte los huevos batidos, añade el queso y dobla al cuajar.',
      ],
    },
    {
      title: 'Batido verde de espinaca, piña y limón',
      prepTime: '4 min',
      caloriesApprox: '90 kcal',
      benefit: 'Vitamina C mejora absorción del hierro y luteína de la espinaca',
      ingredients: [
        '1 puñado generoso de espinaca cruda lavada',
        '1 taza de piña oro miel en cubos',
        'Jugo de 1/2 limón y 1 vaso de agua',
      ],
      steps: [
        'Licúa primero la espinaca con el agua 20 segundos.',
        'Añade piña y limón y procesa hasta quedar sedoso.',
      ],
    },
  ],
  'pepino-cohombro': [
    {
      title: 'Ensalada fresca de pepino, tomate chonto y queso campesino',
      prepTime: '6 min',
      caloriesApprox: '140 kcal',
      benefit: 'Hidratante, baja en calorías y equilibrada en calcio',
      ingredients: [
        '1/2 pepino cohombro en medias lunas con cáscara',
        '1 tomate chonto en cubos',
        '50 g de queso campesino, limón y orégano',
      ],
      steps: [
        'Mezcla el pepino y tomate bien fríos en un bol.',
        'Agrega el queso y adereza con limón, orégano y 1 cdta de aceite de oliva.',
      ],
    },
    {
      title: 'Dip cremoso de yogur griego, pepino rallado y ajo (Tzatziki)',
      prepTime: '7 min',
      caloriesApprox: '95 kcal',
      benefit: 'Probióticos y frescura en reemplazo de salsas procesadas',
      ingredients: [
        '1/2 pepino cohombro rallado y escurrido',
        '150 ml de yogur griego natural',
        '1/2 diente de ajo rallado y limón',
      ],
      steps: [
        'Exprime el exceso de agua del pepino rallado.',
        'Mezcla con el yogur, ajo, limón y cilantro picado.',
      ],
    },
  ],
  'habichuela-verde': [
    {
      title: 'Habichuelas salteadas al ajo y ajonjolí tostado',
      prepTime: '12 min',
      caloriesApprox: '115 kcal',
      benefit: 'Crujientes con vitamina K y mínima grasa añadida',
      ingredients: [
        '200 g de habichuela verde despuntada',
        '2 dientes de ajo laminados',
        '1 cdta de aceite de oliva y 1 cdta de ajonjolí',
      ],
      steps: [
        'Blanquea las habichuelas 3 minutos en agua hirviendo y escurre.',
        'Saltea 3 minutos con aceite de oliva, ajo y ajonjolí.',
      ],
    },
    {
      title: 'Perico saludable con habichuela tierna y tomate',
      prepTime: '10 min',
      caloriesApprox: '210 kcal',
      benefit: 'Desayuno saciante que suma vegetales fibrosos al huevo',
      ingredients: [
        '1 taza de habichuela picada en trocitos precocida al vapor',
        '2 huevos AA y 1 tomate chonto picado',
        '1 tallo de cebolla junca',
      ],
      steps: [
        'Sofríe ligeramente cebolla, tomate y habichuela.',
        'Agrega los huevos batidos y revuelve a fuego suave.',
      ],
    },
  ],
  'repollo-blanco': [
    {
      title: 'Ensalada crujiente de repollo blanco, zanahoria y limón',
      prepTime: '8 min',
      caloriesApprox: '80 kcal',
      benefit: 'Fibra prebiótica y vitamina C sin mayonesas pesadas',
      ingredients: [
        '2 tazas de repollo blanco finamente picado',
        '1/2 zanahoria rallada',
        'Jugo de 1 limón, cilantro y 1 cdta de aceite de oliva',
      ],
      steps: [
        'Lava y escurre muy bien el repollo picado.',
        'Mezcla con zanahoria, limón, cilantro y pizca de sal.',
      ],
    },
    {
      title: 'Salteado rápido de repollo con huevo y cebolla junca',
      prepTime: '10 min',
      caloriesApprox: '185 kcal',
      benefit: 'Cena económica alta en fibra y proteína',
      ingredients: [
        '2 tazas de repollo en tiras finas',
        '2 huevos batidos y cebolla junca',
        '1 cdta de salsa baja en sodio o especias',
      ],
      steps: [
        'Saltea el repollo a fuego alto 4 minutos hasta quedar tierno pero crujiente.',
        'Haz un espacio, cuaja los huevos revueltos e integra todo.',
      ],
    },
  ],
  'remolacha-roja': [
    {
      title: 'Carpaccio tibio de remolacha asada con cuajada y limón',
      prepTime: '25 min',
      caloriesApprox: '155 kcal',
      benefit: 'Nitratos naturales vasodilatadores y antioxidantes betalaínas',
      ingredients: [
        '1 remolacha mediana cocida al vapor o asada',
        '50 g de cuajada fresca',
        'Jugo de limón y pimienta negra',
      ],
      steps: [
        'Corta la remolacha cocida en láminas finas.',
        'Distribuye la cuajada desmenuzada encima y rocía limón y aceite de oliva.',
      ],
    },
    {
      title: 'Jugo energético de remolacha, zanahoria y naranja',
      prepTime: '6 min',
      caloriesApprox: '110 kcal',
      benefit: 'Mejora oxigenación y rendimiento físico natural',
      ingredients: [
        '1/2 remolacha cruda pelada en trozos',
        '1 zanahoria pequeña',
        'Jugo de 2 naranjas Valencia',
      ],
      steps: [
        'Licúa todos los ingredientes con 1/2 vaso de agua.',
        'Toma fresco antes de caminar o entrenar.',
      ],
    },
  ],
  'calabacin-verde': [
    {
      title: 'Espaguetis de calabacín salteados con pollo y tomate',
      prepTime: '14 min',
      caloriesApprox: '235 kcal',
      benefit: 'Sustituto ultra ligero de pasta tradicional',
      ingredients: [
        '1 calabacín verde cortado en tiras finas o espirales',
        '120 g de pechuga de pollo en tiras',
        '2 tomates chonto picados y ajo',
      ],
      steps: [
        'Dora las tiras de pollo con ajo 5 minutos y retira.',
        'Saltea el calabacín con el tomate solo 3 minutos al dente e integra el pollo.',
      ],
    },
    {
      title: 'Crema ligera de calabacín con espinaca y queso campesino',
      prepTime: '15 min',
      caloriesApprox: '160 kcal',
      benefit: 'Reconfortante, hidratante y sin cremas de leche pesadas',
      ingredients: [
        '1 calabacín troceado y 1 taza de espinaca',
        '1/4 cebolla cabezona y 1.5 tazas de agua',
        '30 g de queso campesino para cremosidad',
      ],
      steps: [
        'Hierve calabacín y cebolla 8 minutos; agrega la espinaca al final.',
        'Licúa con el queso campesino hasta lograr crema aterciopelada.',
      ],
    },
  ],
  'coliflor-fresca': [
    {
      title: 'Arroz ligero de coliflor salteado con arveja y zanahoria',
      prepTime: '12 min',
      caloriesApprox: '115 kcal',
      benefit: 'Aporta vitamina C y colina con una fracción de carbohidratos',
      ingredients: [
        '2 tazas de floretes de coliflor rallados o procesados como arroz',
        '1/4 taza de arveja verde y zanahoria en cubitos',
        'Cebolla junca y 1 cdta de aceite de oliva',
      ],
      steps: [
        'Saltea cebolla, zanahoria y arveja precocida 3 minutos.',
        'Añade la coliflor rallada y cocina 4 minutos sin tapar para mantener textura suelta.',
      ],
    },
    {
      title: 'Coliflor rostizada al limón, cúrcuma y pimienta',
      prepTime: '20 min',
      caloriesApprox: '105 kcal',
      benefit: 'Crujiente por fuera con curcumina antiinflamatoria',
      ingredients: [
        '2 tazas de floretes medianos de coliflor',
        '1/2 cdta de cúrcuma y ajo en polvo',
        '1 cdta de aceite de oliva y limón',
      ],
      steps: [
        'Mezcla los floretes secos con aceite y especias.',
        'Lleva a horno o airfryer a 195 °C por 16 minutos hasta dorar puntas.',
      ],
    },
  ],
  'name-espino': [
    {
      title: 'Mote ligero de ñame espino y queso campesino',
      prepTime: '28 min',
      caloriesApprox: '285 kcal',
      benefit: 'Clásico costeño nutritivo rico en potasio y fibra con grasa moderada',
      ingredients: [
        '200 g de ñame espino pelado en cubos',
        '60 g de queso campesino en cubos',
        'Cebolla junca, ajo, tomate y gotas de limón',
      ],
      steps: [
        'Cocina el ñame en agua con ajo hasta que espese naturalmente el caldo.',
        'Prepara un sofrito ligero de cebolla y tomate e incorpora con el queso al apagar.',
      ],
    },
    {
      title: 'Puré sedoso de ñame con ajo asado y cilantro',
      prepTime: '20 min',
      caloriesApprox: '195 kcal',
      benefit: 'Energía limpia sin mantequilla en exceso',
      ingredients: [
        '180 g de ñame espino cocido',
        '1 diente de ajo cocido y 2 cdas de leche o caldo',
        'Cilantro fresco picado',
      ],
      steps: [
        'Tritura el ñame caliente con el ajo y líquido hasta textura cremosa.',
        'Termina con cilantro y aceite de oliva.',
      ],
    },
  ],
  'papa-sabanera': [
    {
      title: 'Papas sabaneras chorreadas saludables con queso campesino',
      prepTime: '22 min',
      caloriesApprox: '245 kcal',
      benefit: 'Versión ligera del clásico andino usando hogao sin exceso de aceite',
      ingredients: [
        '2 papas sabaneras peladas a medias cocidas al vapor',
        '1 tomate chonto y cebolla junca picados',
        '40 g de queso campesino rallado',
      ],
      steps: [
        'Cocina las papas hasta que queden firmes y tiernas.',
        'Prepara hogao con 1 cdta de aceite, mezcla con el queso derretido y baña las papas.',
      ],
    },
    {
      title: 'Ajiaco casero ligero con pollo y papa sabanera',
      prepTime: '35 min',
      caloriesApprox: '310 kcal',
      benefit: 'Plato completo equilibrado en carbohidrato, proteína y fibra',
      ingredients: [
        '1 papa sabanera, 1 papa pastusa y 3 papas criollas',
        '120 g de pechuga de pollo desmechada',
        'Mazorca, guascas y cilantro',
      ],
      steps: [
        'Cocina el pollo con las papas en rodajas y guascas hasta espesar.',
        'Sirve con aguacate Hass y alcaparras al gusto.',
      ],
    },
  ],
  'garbanzo-seco': [
    {
      title: 'Hummus casero tradicional de garbanzo, ajo y limón',
      prepTime: '12 min',
      caloriesApprox: '190 kcal',
      benefit: 'Fibra prebiótica y proteína vegetal cremosa para untar',
      ingredients: [
        '1 taza de garbanzos cocidos (remojados previamente)',
        'Jugo de 1 limón y 1/2 diente de ajo',
        '1 cda de aceite de oliva y 2 cdas de agua de cocción',
      ],
      steps: [
        'Procesa los garbanzos tibios con limón, ajo y aceite.',
        'Añade agua de cocción poco a poco hasta lograr textura cremosa; acompaña con zanahoria y pepino.',
      ],
    },
    {
      title: 'Garbanzos especiados crujientes en airfryer',
      prepTime: '18 min',
      caloriesApprox: '175 kcal',
      benefit: 'Snack crocante alto en proteína y fibra frente a paquetes fritos',
      ingredients: [
        '1 taza de garbanzos cocidos bien secos',
        '1 cdta de aceite de oliva',
        'Pimentón en polvo, comino y pizca de sal',
      ],
      steps: [
        'Seca los garbanzos con paño limpio y mezcla con aceite y especias.',
        'Hornea a 195 °C por 15 minutos agitando a la mitad.',
      ],
    },
  ],
  'panela-campesina': [
    {
      title: 'Aguapanela tibia con limón Tahití y jengibre (porción ligera)',
      prepTime: '8 min',
      caloriesApprox: '75 kcal',
      benefit: 'Bebida tradicional reconfortante con aporte moderado de minerales',
      ingredients: [
        '1 trozo pequeño de panela (~15 g)',
        '1 taza de agua caliente',
        'Jugo de 1/2 limón Tahití y 2 láminas de jengibre',
      ],
      steps: [
        'Hierve el agua con el jengibre y disuelve la porción pequeña de panela.',
        'Exprime el limón al retirar del fuego.',
      ],
    },
    {
      title: 'Glaseado cítrico de naranja y panela para pollo o cerdo',
      prepTime: '10 min',
      caloriesApprox: '90 kcal',
      benefit: 'Realza dorados naturales evitando salsas BBQ industriales',
      ingredients: [
        '1 cda de panela rallada',
        'Jugo de 1 naranja Valencia y 1 diente de ajo',
        'Pimienta negra',
      ],
      steps: [
        'Reduce el jugo de naranja con ajo y panela rallada por 5 minutos.',
        'Pincela sobre pechuga de pollo o lomo de cerdo en los últimos minutos de plancha.',
      ],
    },
  ],
  'avena-hojuelas': [
    {
      title: 'Avena nocturna con mora de Castilla y chía',
      prepTime: '5 min',
      caloriesApprox: '250 kcal',
      benefit: 'Beta-glucanos protectores del corazón y antioxidantes sin cocción',
      ingredients: [
        '1/2 taza de avena en hojuelas',
        '1/2 taza de leche o bebida vegetal y 1/4 taza yogur',
        '1/3 taza de moras frescas y 1 cdta de chía',
      ],
      steps: [
        'Mezcla avena, leche, yogur y chía en un frasco tapado y refrigera toda la noche.',
        'Corona con moras o banano por la mañana.',
      ],
    },
    {
      title: 'Panqueques de avena, banano y huevo (sin harinas refinadas)',
      prepTime: '10 min',
      caloriesApprox: '275 kcal',
      benefit: 'Desayuno completo alto en fibra y proteína',
      ingredients: [
        '1/2 taza de avena en hojuelas',
        '1 banano maduro y 1 huevo AA',
        'Pizca de canela',
      ],
      steps: [
        'Licúa todos los ingredientes 30 segundos.',
        'Cocina por porciones en sartén antiadherente 2 minutos por lado.',
      ],
    },
  ],
  'huevo-rojo-aa': [
    {
      title: 'Huevos revueltos cremosos con tomate chonto, espinaca y aguacate',
      prepTime: '8 min',
      caloriesApprox: '280 kcal',
      benefit: 'Proteína de valor biológico máximo + colina y grasas saludables',
      ingredients: [
        '2 huevos rojos AA',
        '1/2 tomate chonto y puñado de espinaca',
        '1/4 aguacate Hass para servir',
      ],
      steps: [
        'Saltea tomate y espinaca 2 minutos en sartén antiadherente.',
        'Agrega los huevos batidos y revuelve suavemente; acompaña con aguacate.',
      ],
    },
    {
      title: 'Muffins horneados de huevo con brócoli y pimentón',
      prepTime: '18 min',
      caloriesApprox: '190 kcal',
      benefit: 'Desayuno práctico para preparar con anticipación sin frituras',
      ingredients: [
        '3 huevos rojos AA batidos',
        '1/2 taza de brócoli y pimentón picados fino',
        '30 g de queso campesino',
      ],
      steps: [
        'Reparte los vegetales y queso en 3 moldes de muffin.',
        'Cubre con huevo batido y hornea a 180 °C por 14 minutos.',
      ],
    },
  ],
  'queso-campesino': [
    {
      title: 'Arepa asada de maíz con queso campesino y aguacate',
      prepTime: '10 min',
      caloriesApprox: '295 kcal',
      benefit: 'Desayuno balanceado en calcio, proteína y grasa saludable',
      ingredients: [
        '1 arepa pequeña de maíz asada sin mantequilla',
        '60 g de queso campesino tajado',
        '1/4 aguacate Hass machacado con limón',
      ],
      steps: [
        'Asa la arepa y funda brevemente el queso encima.',
        'Corona con aguacate fresco y cilantro.',
      ],
    },
    {
      title: 'Ensalada tibia de tomate chonto, queso campesino a la plancha y albahaca/cilantro',
      prepTime: '8 min',
      caloriesApprox: '215 kcal',
      benefit: 'Combinación fresca alta en calcio y licopeno',
      ingredients: [
        '70 g de queso campesino en tajada gruesa',
        '1 tomate chonto en rodajas',
        'Cilantro fresco y 1 cdta de aceite de oliva',
      ],
      steps: [
        'Dora el queso en sartén antiadherente bien caliente 1.5 minutos por lado.',
        'Sirve sobre el tomate fresco con cilantro y aceite.',
      ],
    },
  ],
  'cuajada-fresca': [
    {
      title: 'Cuajada fresca con fresas, moras y toque de miel o canela',
      prepTime: '4 min',
      caloriesApprox: '165 kcal',
      benefit: 'Postre o merienda muy baja en sodio y alta en proteína caseína',
      ingredients: [
        '80 g de cuajada fresca en trozos',
        '1/2 taza de fresas o moras frescas',
        'Canela en polvo',
      ],
      steps: [
        'Sirve la cuajada fría en plato hondo.',
        'Agrega las frutas lavadas y espolvorea canela.',
      ],
    },
    {
      title: 'Ensalada verde con cuadritos de cuajada y mango pintón',
      prepTime: '7 min',
      caloriesApprox: '190 kcal',
      benefit: 'Equilibrio ligero entre calcio lácteo y antioxidantes frutales',
      ingredients: [
        '2 tazas de lechuga batavia y espinaca',
        '60 g de cuajada en cubos y 1/2 mango pintón',
        'Aderezo de limón y oliva',
      ],
      steps: [
        'Mezcla las hojas verdes con el mango y la cuajada.',
        'Aliña justo al servir.',
      ],
    },
  ],
  'leche-entera': [
    {
      title: 'Batido de leche entera fresca, banano y avena',
      prepTime: '4 min',
      caloriesApprox: '235 kcal',
      benefit: 'Recuperación completa con calcio, potasio y carbohidratos naturales',
      ingredients: [
        '1 vaso de leche entera fresca fría',
        '1 banano maduro y 2 cdas de avena',
        'Pizca de canela',
      ],
      steps: [
        'Licúa todos los ingredientes 45 segundos.',
        'Sirve de inmediato sin añadir azúcar.',
      ],
    },
    {
      title: 'Leche dorada tibia con cúrcuma, jengibre y canela',
      prepTime: '6 min',
      caloriesApprox: '140 kcal',
      benefit: 'Bebida nocturna relajante y antiinflamatoria',
      ingredients: [
        '1 taza de leche entera fresca',
        '1/2 cdta de cúrcuma y pizca de pimienta negra',
        'Canela y ralladura de jengibre',
      ],
      steps: [
        'Calienta la leche a fuego suave sin dejar hervir con las especias.',
        'Bate con molinillo o cuchara y bebe tibia.',
      ],
    },
  ],
  'costilla-cerdo': [
    {
      title: 'Costilla de cerdo al horno con adobo de naranja, ajo y limón',
      prepTime: '40 min',
      caloriesApprox: '340 kcal',
      benefit: 'Cocción al horno desengrasada rica en tiamina (B1) y zinc',
      ingredients: [
        '200 g de costilla de cerdo carnuda limpia de grasa superficial',
        'Jugo de 1 naranja, 1 limón y 2 dientes de ajo',
        'Orégano, comino y pimienta',
      ],
      steps: [
        'Marina la costilla 20 minutos en el adobo cítrico.',
        'Hornea sobre rejilla a 190 °C por 30–35 minutos para que escurra grasa excedente y dore.',
      ],
    },
    {
      title: 'Sancocho liviano de costilla de cerdo con yuca y ahuyama',
      prepTime: '45 min',
      caloriesApprox: '355 kcal',
      benefit: 'Caldo tradicional desgrasado rico en colágeno y fibra vegetal',
      ingredients: [
        '180 g de costilla carnuda previamente sellada y desgrasada',
        '1 trozo de yuca, ahuyama y mazorca',
        'Cilantro fresco y cebolla junca',
      ],
      steps: [
        'Hierve la costilla 20 minutos y retira espuma/grasa de la superficie.',
        'Añade yuca, ahuyama y mazorca hasta ablandar; sirve con cilantro picado.',
      ],
    },
  ],
  'pargo-rojo': [
    {
      title: 'Pargo rojo en papillote con pimentón, limón y cilantro',
      prepTime: '20 min',
      caloriesApprox: '215 kcal',
      benefit: 'Cocción en sus jugos que preserva selenio, B12 y proteína magra',
      ingredients: [
        '1 filete o posta de pargo rojo fresco',
        'Tiras de pimentón rojo, cebolla cabezona y cilantro',
        'Rodajas de limón Tahití y 1 cdta de aceite de oliva',
      ],
      steps: [
        'Coloca el pescado sobre papel pergamino o aluminio con vegetales y limón.',
        'Cierra el paquete hermético y hornea a 190 °C por 14 minutos.',
      ],
    },
    {
      title: 'Filete de pargo a la plancha sobre puré de arracacha',
      prepTime: '18 min',
      caloriesApprox: '265 kcal',
      benefit: 'Plato gourmet colombiano bajo en grasa y alto en antioxidantes',
      ingredients: [
        '1 filete de pargo rojo con piel',
        '1 taza de puré de arracacha amarilla cocida',
        'Ajo, limón y cilantro',
      ],
      steps: [
        'Sella el pargo en sartén bien caliente 3 minutos por el lado de la piel y 2 por el otro.',
        'Sirve sobre puré tibio de arracacha y rocía limón.',
      ],
    },
  ],
};

export function getHealthyRecipesForProduct(
  productId: string,
  productName: string,
  category: ProductCategory
): HealthyRecipe[] {
  const exact = HEALTHY_RECIPES_BY_PRODUCT[productId];
  if (exact && exact.length > 0) return exact;

  // Deterministic fallback if a new product is added later (still 0 API cost)
  return [
    {
      title: `Preparación fresca con ${productName}`,
      prepTime: '12 min',
      caloriesApprox: '210 kcal',
      benefit: `Aprovecha los nutrientes naturales propios de ${category.toLowerCase()} sin ultraprocesados`,
      ingredients: [
        `1 porción de ${productName} fresco`,
        'Limón Tahití o hierbas frescas (cilantro/orégano)',
        '1 cdta de aceite de oliva extra virgen',
      ],
      steps: [
        'Lava y corta los ingredientes frescos.',
        'Prefiere cocción breve al vapor, plancha o consumo en crudo según el alimento.',
        'Adereza con limón, hierbas y aceite de oliva justo antes de servir.',
      ],
    },
  ];
}
