## **Bloomers Frontend Web App**

Vue.js (CDN) and Bootstrap 5 frontend for my university coursework project (Middlesex University Mauritius, CST3144): **Bloomers**, an after-school activities booking platform for learners aged 8–15 across Mauritius.

Built to feel like a real, welcoming platform for Mauritian families and international educators, while strictly following the module's requirements.

### **Project Links**

* **Vue Frontend GitHub Repository:** https://github.com/maazi-paschal/bloomers-frontend-M01140018
* **GitHub Pages Live Frontend:** https://maazi-paschal.github.io/bloomers-frontend-M01140018
* **Express Backend GitHub Repository:** https://github.com/maazi-paschal/bloomers-backend-M01140018
* **Render Live `/lessons` Endpoint:** https://bloomers-backend-m01140018.onrender.com/lessons

### **Tech Stack & Dependencies**

* **Frontend Framework:** Vue 3 via CDN (`vue.global.prod.js`)
* **Styling & Icons:** Bootstrap 5.3 CDN, Font Awesome 7 CDN, Google Fonts (`Plus Jakarta Sans`), and custom CSS (`styles.css`)
* **Networking:** Native browser `fetch()` API with `async`/`await`
* **Hosting:** GitHub Pages (connected to the Express/MongoDB Atlas backend on Render)

### **Key Features & Coursework Alignment**

* **Multi-View Navigation (`currentView`):** Seamless single-page navigation across **Home** (starting landing page with hero, benefits, and reviews), **Lessons**, **About Us**, **How to Book** (with FAQs), **Help & Contact Us**, **Cart**, and **Privacy Policy**.
* **Live Lessons Catalog (`GET /lessons`):** Renders lessons dynamically with `v-for`, showing topic, hub location (**Quatre Bornes**, **Rose Hill**, **Ébène**), international teacher, price (`Rs.`), available spaces (`space`), and lesson images served from the backend (`/images/<filename>`).
* **Search, Filtering & Sorting:**
  * Live search connected to `GET /search?q=<term>` across topic, hub, teacher, price, and spaces.
  * Hub location dropdown filter and dynamic teacher filter (`availableTeachers`).
  * Sort by **Topic**, **Location**, **Price**, or **Spaces Left** in **Ascending** or **Descending** order.
* **Shopping Cart & Space Tracking:**
  * **Add to Cart** decrements visible lesson spaces immediately and disables automatically when `space === 0`.
  * Cart button stays disabled when the cart is empty (unless already viewing the cart).
  * Increase, decrease, or remove items inside the cart with live `Rs.` total calculations.
* **Checkout & Validation:**
  * Regex-validated **Full Name** (letters, spaces, hyphens, and apostrophes) and **Mauritian Mobile Number** (`+230` prefix with 8 digits starting with `5` or `7` as per Mauritian patterns).
  * Submits orders via `POST /orders`, persists updated space counts via `PUT /lessons/:id`, and displays an order confirmation popup modal.

### **Project Structure**

```text
bloomers-frontend-M01140018/
├── index.html   # Main layout, navbar, all page views, cart/checkout form, footer & confirmation modal
├── app.js       # Vue 3 app instance, API fetch calls, search/filter/sort logic & cart/order state
├── styles.css   # Bloomers palette tokens, typography, layout shell, button/nav/footer styles & [v-cloak]
└── README.md    # Project overview, required coursework links & setup notes
```


### **Backend Connection** (`app.js`)

The frontend connects to the hosted Express API via `apiBaseUrl` in `app.js`:

```js
apiBaseUrl: "https://bloomers-backend-m01140018.onrender.com"
```

*Note: (For local backend testing, this can be switched to `http://localhost:3000`.)*

### **Running Locally**

1. Clone the repository: `git clone https://github.com/maazi-paschal/bloomers-frontend-M01140018.git`
2. Open the folder and serve the static files locally (e.g., VS Code **Live Server**).
3. Open the local URL in your browser (or visit the live GitHub Pages deployment above).