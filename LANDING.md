# 🔥 MR.V Ecommerce - Landing Page Premium

## ✨ Lo que se creó

### **Landing Page Completa con CSS Puro**

Una landing page espectacular inspirada en Apple, Meta Quest y Platacard, con animaciones GSAP de alta calidad.

---

## 📂 Estructura Creada

```
src/
├── components/
│   ├── layout/
│   │   ├── Header.tsx          # Header sticky con carrito y auth
│   │   ├── Header.module.css
│   │   ├── Footer.tsx          # Footer completo con redes sociales
│   │   └── Footer.module.css
│   ├── Hero.tsx                # Hero section con animaciones GSAP
│   ├── Hero.module.css
│   ├── ProductShowcase.tsx     # Catálogo de productos destacados
│   └── ProductShowcase.module.css

app/
├── (frontend)/                 # Route group para tu tienda
│   ├── layout.tsx              # Layout con Header y Footer
│   ├── globals.css             # Estilos globales CSS puro
│   └── page.tsx                # Homepage con Hero + Products
│
└── (payload)/                  # Admin panel (separado)
    └── ...
```

---

## 🎨 Features Implementados

### **1. Header Sticky**

- ✅ Logo MR.V con gradiente
- ✅ Navegación (Productos, Categorías, Nosotros)
- ✅ Carrito con badge de cantidad
- ✅ Icono de cuenta/auth
- ✅ Efecto de scroll con backdrop blur
- ✅ Animaciones smooth en hover

### **2. Hero Section**

- ✅ Título principal con gradiente y animaciones GSAP
- ✅ Subtítulo descriptivo
- ✅ 2 CTAs (Explorar Colección + Ver Ofertas)
- ✅ Background con orbe de gradiente animado
- ✅ Grid pattern con mask
- ✅ Scroll indicator animado
- ✅ Parallax en scroll

### **3. Product Showcase**

- ✅ Grid responsivo de productos
- ✅ 6 productos de ejemplo con placeholders
- ✅ Animaciones con GSAP ScrollTrigger
- ✅ Stagger effect en entrada
- ✅ Hover effects con elevación
- ✅ Badges de categoría
- ✅ Botón "Agregar" con rotación
- ✅ Botón "Ver Todo el Catálogo"

### **4. Footer**

- ✅ 4 columnas: Brand, Tienda, Ayuda, Redes Sociales
- ✅ Links organizados
- ✅ Iconos de redes sociales con hover effects
- ✅ Copyright y links legales
- ✅ Responsive

---

## 🎯 Colores Aplicados

```css
--color-brand-red: #ff0000 /* Rojo principal */
  --color-brand-red-vibrant: #e31e24 /* Rojo vibrante */
  --color-brand-red-dark: #c41e3a /* Rojo oscuro */ --color-brand-black: #000000
  /* Negro */ --color-brand-black-soft: #1a1a1a /* Negro suave */
  --color-brand-white: #ffffff /* Blanco */ --color-brand-gray-medium: #808080
  /* Gris medio */ --color-brand-gray-dark: #404040 /* Gris oscuro */;
```

---

## 🚀 Animaciones GSAP

### **Hero**

- Entrada: Título, subtítulo y CTAs con stagger
- Scroll: Parallax con fade out
- Orbe: Pulse animation infinita

### **Products**

- Título: Fade in y slide up con ScrollTrigger
- Cards: Entrada con rotación 3D y stagger
- Hover: Elevación y escala con GSAP

---

## 📱 Responsive

- ✅ Desktop (1400px+)
- ✅ Tablet (768px - 1024px)
- ✅ Mobile (< 768px)

---

## 🎨 CSS Puro - NO Tailwind

Todo está hecho con **CSS Modules** y variables CSS:

- `Header.module.css`
- `Footer.module.css`
- `Hero.module.css`
- `ProductShowcase.module.css`
- `globals.css`

---

## 🔥 Próximos Pasos

1. **Integrar datos reales de Payload**
   - Reemplazar productos de ejemplo con `getPayload()`
   - Conectar con colección Products

2. **Añadir funcionalidad al carrito**
   - Context API o Zustand
   - LocalStorage persistence

3. **Crear páginas de producto individual**
   - `/productos/[slug]`
   - Galería de imágenes
   - Selector de tallas

4. **Implementar autenticación**
   - Login/Registro
   - Panel de cuenta

5. **Checkout y pagos**
   - Formulario de envío
   - Integración con Stripe

---

## 🎯 Comandos

```bash
# Iniciar desarrollo
npm run dev

# Acceder a la landing
http://localhost:3000

# Acceder al admin
http://localhost:3000/admin
```

---

## 💡 Notas

- **Sin Tailwind**: Todo con CSS puro como solicitaste
- **GSAP incluido**: Ya instalado y configurado
- **Modular**: Componentes reutilizables
- **Performante**: ScrollTrigger optimizado
- **Accesible**: ARIA labels y semántica correcta

---

**🔴 MR.V - La pasión se viste de gloria ⚽**
