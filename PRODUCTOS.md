# 🎯 Guía de Administración y Productos - MR.V Ecommerce

## 📋 Panel de Administración (Payload CMS)

### Acceso al Admin Panel

El panel de administración está disponible en:

```
http://localhost:3000/admin
```

### Funcionalidades del Admin

#### 1. **Productos**

- ✅ Subir y gestionar jerseys restaurados
- ✅ Galería de imágenes (hasta 10 por producto)
- ✅ Gestión de tallas disponibles
- ✅ Precios y descuentos
- ✅ Control de inventario (stock)
- ✅ Marca de "Restaurado"
- ✅ SEO optimizado

#### 2. **Categorías**

- Organiza los jerseys por categorías
- Filtrado en el catálogo

#### 3. **Pedidos (Orders)**

- Gestión completa de pedidos
- Estados de envío
- Historial de compras

#### 4. **Medios (Media)**

- Biblioteca de imágenes
- Optimización automática
- Límite: 5MB por archivo

---

## 🛍️ Página de Detalle de Producto

### Ruta

```
/productos/[slug]
```

### Características UX/UI

#### Diseño Ultra Moderno

- ✨ **Animaciones GSAP** - Entradas suaves y profesionales
- 🎨 **Glassmorphism** - Efectos de vidrio esmerilado
- 🌈 **Gradientes dinámicos** - Orbes de color animados
- 📱 **Responsive** - Adaptado a móvil, tablet y desktop
- 🔥 **Hover effects** - Interacciones micro sofisticadas

#### Componentes Principales

1. **Galería de Imágenes**
   - Imagen principal con efecto de glow al hover
   - Miniaturas con navegación
   - Zoom suave en hover
   - Sticky positioning en desktop

2. **Información del Producto**
   - Breadcrumb navigation
   - Badge de "Restaurado" (si aplica)
   - Título con gradiente
   - Equipo (ej: Real Madrid)
   - Precio con descuento opcional

3. **Selectores**
   - **Tallas**: Botones con estado activo
   - **Cantidad**: Control +/- con animaciones
   - Validación: no se puede agregar sin talla

4. **Call to Action**
   - Botón "Agregar al Carrito" con efecto shine
   - Ícono SVG animado
   - Estado deshabilitado si falta talla

5. **Features**
   - ✅ 100% Auténtico
   - ⏱️ Envío 24-48h
   - 📋 Garantía de calidad

6. **Descripción**
   - Rich text support
   - Diseño limpio y legible

---

## 📊 Schema de Productos

### Campos Principales

```typescript
{
  title: string                    // Título del jersey
  slug: string                     // URL amigable (auto-generado)
  description: richText            // Descripción completa
  price: number                    // Precio actual
  compareAtPrice?: number          // Precio antes de descuento
  sku: string                      // Código único

  images: [                        // Hasta 10 imágenes
    { image: Media }
  ]

  sizes: [                         // Tallas disponibles
    { size: string }               // XS, S, M, L, XL, XXL
  ]

  team?: string                    // Equipo (ej: FC Barcelona)
  isRestored: boolean              // ¿Ha sido restaurado?

  category: Relationship           // Categoría del producto
  stock: number                    // Unidades disponibles
  isActive: boolean                // Visible en la tienda
  weight?: number                  // Peso en kg (para envío)

  seo: {                          // Metadatos SEO
    title: string
    description: string
    keywords: string[]
  }
}
```

---

## 🚀 Próximos Pasos

### Para agregar productos:

1. **Accede al admin**: `http://localhost:3000/admin`
2. **Crea/Login** con un usuario admin
3. **Ve a Products** en el sidebar
4. **Click en "Create New"**
5. **Completa los campos**:
   - ✅ Título (ej: "Jersey Real Madrid 2000")
   - ✅ Precio
   - ✅ Imágenes (arrastra y suelta)
   - ✅ Tallas (agrega: S, M, L, XL, etc.)
   - ✅ Stock
   - ✅ Team (ej: "Real Madrid")
   - ✅ Marca "isRestored" si fue restaurado
6. **Guarda y publica**

### Para ver el producto:

- Automáticamente estará en: `/productos/[slug-del-producto]`
- Aparecerá en el catálogo principal

---

## 🎨 Personalización de Estilos

Los estilos están en:

```
src/components/products/ProductDetail.module.css
```

Variables CSS disponibles:

- `--color-brand-red`
- `--color-brand-red-vibrant`
- `--spacing-*`
- `--font-size-*`
- `--transition-*`

---

## 🔧 Integración con Carrito

El botón "Agregar al Carrito" está preparado para integración:

```typescript
const handleAddToCart = () => {
  // TODO: Implementar lógica del carrito
  console.log("Agregado:", { product, size: selectedSize, quantity });
};
```

**Próximas implementaciones**:

- Context API o Zustand para el carrito
- LocalStorage para persistencia
- Animación de "agregado al carrito"
- Mini-carrito en el header

---

## 📱 Responsive Breakpoints

- **Mobile**: < 640px
- **Tablet**: 640px - 1024px
- **Desktop**: > 1024px

La galería se convierte en columna única en móvil.

---

## ✨ Efectos Visuales

### Background Decorativo

- Orbes de gradientes rojos animados
- Grid sutil con mask radial
- Animaciones infinitas suaves

### Animaciones GSAP

- Fade in de imagen: scale + opacity
- Slide in de info: x-axis
- Pop del precio: scale + back ease
- Descripción: fade up

### Microinteracciones

- Hover en imagen: scale + glow
- Hover en thumbnails: translateY
- Hover en botones: shine effect
- Hover en tallas: scale + shadow

---

## 🐛 Troubleshooting

### Productos no aparecen

- Verifica que `isActive: true`
- Revisa el stock > 0
- Confirma que tenga al menos 1 imagen

### Admin no carga

- Verifica `DATABASE_URI` en `.env`
- Confirma que PostgreSQL esté corriendo
- Revisa `PAYLOAD_SECRET` configurado

### Imágenes no se ven

- Verifica la colección `Media` configurada
- Revisa límites de tamaño (5MB max)
- Confirma permisos de upload

---

## 🎯 Resultado Final

Una página de producto de nivel empresarial con:

- ✅ Diseño ultra moderno y atractivo
- ✅ UX/UI profesional
- ✅ Animaciones sofisticadas
- ✅ Responsive completo
- ✅ Integración total con Payload CMS
- ✅ Preparada para carrito de compras

**Admin**: `http://localhost:3000/admin`
**Producto ejemplo**: `http://localhost:3000/productos/jersey-real-madrid-2000`
