const { createApp } = Vue;

createApp({
  // data properties for the vue instance
  data() {
    return {
      apiBaseUrl: "https://bloomers-backend-m01140018.onrender.com",
      lessons: [],
      currentView: "home", // 'lessons' | 'about' | 'how-to-book' | 'help' | 'cart' | 'privacy'
      cart: [],
      searchQuery: "",
      selectedHub: "all",
      selectedTeacher: "all",
      sortBy: "topic",
      sortOrder: "asc",
      searchTimer: null,
      loading: false,
      errorMessage: "",
      // checkout form & validation state
      countryCode: "+230",
      customerName: "",
      customerPhone: "",
      checkoutSubmitted: false,
      checkoutMessage: "",
      checkoutError: "",
      submittingOrder: false,
      orderSuccessModal: false,
    };
  },

  computed: {
    // to calculate the total cart spaces
    totalCartSpaces() {
      return this.cart.reduce((sum, item) => sum + item.quantity, 0);
    },

    // to calculate the total price of the booked lessons in the cart
    cartTotalPrice() {
      //   return this.cart.reduce(
      //     (total, item) => total + item.price * item.quantity,
      //     0,
      //   );
      let total = 0;
      for (const item of this.cart) {
        total += item.price * item.quantity;
      }
      return total;
    },

    // name form input validation for the checkout
    isNameValid() {
      const cleanedName = this.customerName.trim();
      const fullNameRegex = /^[A-Za-z'-]+(?:\s+[A-Za-z'-]+)+$/;
      return fullNameRegex.test(cleanedName);
    },

    // phone number checkout form input validation (It only allows Mauritian mobile numbers, and they start with 5 or 7)
    isPhoneValid() {
      const cleanedPhone = this.customerPhone.trim();
      const mauritianMobileRegex = /^[57]\d{7}$/;
      return mauritianMobileRegex.test(cleanedPhone);
    },

    // to check if the user can checkout
    isCheckoutValid() {
      return this.cart.length > 0 && this.isNameValid && this.isPhoneValid;
    },

    // message displayed when no lessons match the search or active filters
    noLessonsMessage() {
      const query = this.searchQuery.trim();
      if (query) {
        return `No lesson found for "${query}".`;
      }
      return "No lessons match the selected filters.";
    },

    // fallback-safe message for the order confirmation modal
    orderSuccessMessage() {
      return (
        this.checkoutMessage ||
        "Your booking has been confirmed and lesson spaces have been updated."
      );
    },

    // computed property to get a list of unique teacher names from the lessons array
    availableTeachers() {
      const names = this.lessons
        .map((lesson) =>
          `${lesson.teacherFirstName || ""} ${lesson.teacherLastName || ""}`.trim(),
        )
        .filter((name) => name.length > 0);

      // Deduplicate with Set and sort teacher names alphabetically
      return [...new Set(names)].sort((a, b) =>
        a.localeCompare(b, undefined, { sensitivity: "base" }),
      );
    },

    sortedLessons() {
      // Step 1: Filter by selected hub while keeping all lessons when "all" is chosen
      const hubFiltered =
        this.selectedHub === "all"
          ? this.lessons
          : this.lessons.filter((lesson) =>
              String(lesson.location || "")
                .toLowerCase()
                .includes(this.selectedHub.toLowerCase()),
            );

      // Step 2: Filter by selected teacher (or keep all if "all" is chosen)
      const teacherFiltered =
        this.selectedTeacher === "all"
          ? hubFiltered
          : hubFiltered.filter((lesson) => {
              const fullName =
                `${lesson.teacherFirstName || ""} ${lesson.teacherLastName || ""}`.trim();
              return fullName === this.selectedTeacher;
            });

      // Step 3: Copy before sorting so underlying arrays are not mutated in place
      const list = [...teacherFiltered];
      const field = this.sortBy;
      const direction = this.sortOrder === "asc" ? 1 : -1;

      // comparing pairs of values in the list to put them in order
      return list.sort((a, b) => {
        const valA = a[field];
        const valB = b[field];

        // for numbers
        if (typeof valA === "number" && typeof valB === "number") {
          return (valA - valB) * direction;
        }

        // for alphabetic values, we use localeCompare to compare the string representations of the values, ignoring case sensitivity.
        return (
          String(valA || "").localeCompare(String(valB || ""), undefined, {
            sensitivity: "base",
          }) * direction
        );
      });
    },
  },

  mounted() {
    this.fetchLessons();
  },

  methods: {
    // method to fetch lessons from the API and handle errors
    async fetchLessons() {
      this.loading = true;
      this.errorMessage = "";
      try {
        const response = await fetch(`${this.apiBaseUrl}/lessons`);
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "Unable to load lessons.");
        }
        this.lessons = data;
      } catch (error) {
        this.errorMessage =
          error.message || "We encountered an error while fetching lessons.";
      } finally {
        this.loading = false;
      }
    },

    // method for adding lessons to cart
    addToCart(lesson) {
      // Guard against adding when no spaces remain
      if (lesson.space <= 0) {
        return;
      }

      // Decrement available spaces immediately so UI reflects the booking slot
      lesson.space -= 1;

      const lessonKey = lesson._id || lesson.id;
      const existingItem = this.cart.find(
        (item) => (item._id || item.id) === lessonKey,
      );

      if (existingItem) {
        existingItem.quantity += 1; //if the items is already in the cart just increment instead of adding a new one
      } else {
        this.cart.push({
          id: lesson.id,
          _id: lesson._id,
          topic: lesson.topic,
          location: lesson.location,
          price: lesson.price,
          image: lesson.image,
          quantity: 1,
        });
      }
    },

    // to find a matching lesson
    findMatchingLesson(cartItem) {
      const targetKey = cartItem._id || cartItem.id;
      return this.lessons.find(
        (lesson) => (lesson._id || lesson.id) === targetKey,
      );
    },

    // checking if a particular lesson still has spaces
    hasAvailableSpace(cartItem) {
      const matchingLesson = this.findMatchingLesson(cartItem);
      return matchingLesson ? matchingLesson.space > 0 : false;
    },

    // method to increase the quantity of spaces of a particular lesson in the cart
    increaseCartQuantity(cartItem) {
      const matchingLesson = this.findMatchingLesson(cartItem);
      if (!matchingLesson || matchingLesson.space <= 0) {
        return;
      }

      matchingLesson.space -= 1;
      cartItem.quantity += 1;
    },

    // method to decrease the quantity of spaces of a particular lesson in the cart
    decreaseCartQuantity(cartItem) {
      const matchingLesson = this.findMatchingLesson(cartItem);
      if (matchingLesson) {
        matchingLesson.space += 1;
      }

      //   if the cart item is more than one in the cart, decrease if not, remove it since noting is left
      if (cartItem.quantity > 1) {
        cartItem.quantity -= 1;
      } else {
        this.cart = this.cart.filter(
          (item) => (item._id || item.id) !== (cartItem._id || cartItem.id),
        );
      }
    },

    // method to remove a booked lesson from the cart totally
    removeFromCart(cartItem) {
      const matchingLesson = this.findMatchingLesson(cartItem);
      if (matchingLesson) {
        matchingLesson.space += cartItem.quantity;
      }

      this.cart = this.cart.filter(
        (item) => (item._id || item.id) !== (cartItem._id || cartItem.id),
      );
    },

    // method that runs whenever the user types in the search input field. It clears any existing timer and sets a new one to call the searchLessons method after 250 milliseconds of inactivity.
    handleSearchInput() {
      clearTimeout(this.searchTimer);
      this.searchTimer = setTimeout(() => {
        this.searchLessons();
      }, 250); //250 milliseconds delay to avoid excessive API calls while typing
    },

    // method to search for lessons based on the search query, uses the /search endpoint
    async searchLessons() {
      const trimmed = this.searchQuery.trim();
      if (!trimmed) {
        await this.fetchLessons();
        return;
      }

      this.loading = true;
      this.errorMessage = "";
      try {
        const url = `${this.apiBaseUrl}/search?q=${encodeURIComponent(trimmed)}`;
        const response = await fetch(url);
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "Unable to search lessons.");
        }
        this.lessons = data;
      } catch (error) {
        this.errorMessage =
          error.message || "We encountered an error while searching lessons.";
      } finally {
        this.loading = false;
      }
    },

    // method to clear the search query and reset the lesson list
    clearSearch() {
      this.searchQuery = ""; //clearing input text
      clearTimeout(this.searchTimer);
      this.fetchLessons();
    },

    // method to toggle the sort order between ascending and descending
    toggleSortOrder() {
      this.sortOrder = this.sortOrder === "asc" ? "desc" : "asc";
    },

    // method to submit the order (POST /orders) and sync remaining lesson spaces (PUT /lessons/:id)
    async submitCheckout() {
      this.checkoutSubmitted = true;
      this.checkoutMessage = "";
      this.checkoutError = "";

      if (!this.isCheckoutValid || this.submittingOrder) {
        return;
      }

      this.submittingOrder = true;

      const orderPayload = {
        name: this.customerName.trim(),
        countryCode: this.countryCode,
        phone: this.customerPhone.trim(),
        lessonIDs: this.cart.map((item) => item.id),
        spaces: this.totalCartSpaces,
      };

      try {
        // Step 1: Create the order in MongoDB via POST /orders
        const orderResponse = await fetch(`${this.apiBaseUrl}/orders`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(orderPayload),
        });

        const orderData = await orderResponse.json();
        if (!orderResponse.ok) {
          throw new Error(
            orderData.error || "Unable to complete your booking right now.",
          );
        }

        // Step 2: Update each booked lesson's remaining space count via PUT /lessons/:id
        const spaceUpdateRequests = this.cart.map(async (cartItem) => {
          const matchingLesson = this.findMatchingLesson(cartItem);
          if (!matchingLesson) {
            return;
          }

          const putResponse = await fetch(
            `${this.apiBaseUrl}/lessons/${matchingLesson.id}`,
            {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ space: matchingLesson.space }),
            },
          );

          const putData = await putResponse.json();
          if (!putResponse.ok) {
            throw new Error(
              putData.error ||
                `Order saved, but failed to update spaces for ${cartItem.topic}.`,
            );
          }
        });

        await Promise.all(spaceUpdateRequests);

        // Step 3: Reset cart & form fields, and show confirmation
        const bookedName = this.customerName.trim();
        this.cart = [];
        this.customerName = "";
        this.customerPhone = "";
        this.checkoutSubmitted = false;
        this.checkoutMessage = `Booking confirmed for ${bookedName}!${
          orderData.orderId ? ` (Order ID: ${orderData.orderId})` : ""
        }`;
        this.orderSuccessModal = true;
      } catch (error) {
        this.checkoutError =
          error.message || "Something went wrong while placing your order.";
      } finally {
        this.submittingOrder = false;
      }
    },

    // method to close the order confirmation popup and return to the lessons view
    returnToLessonsAfterOrder() {
      this.orderSuccessModal = false;
      this.checkoutMessage = "";
      this.setView("lessons");
    },

    // to change the current page display and scroll to the top after successful navigation
    setView(view) {
      const validViews = [
        "home",
        "lessons",
        "about",
        "how-to-book",
        "help",
        "cart",
        "privacy",
      ];
      if (validViews.includes(view)) {
        this.currentView = view;
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    },

    // toggle for the art button in the navbar
    toggleCartView() {
      if (this.currentView === "cart") {
        this.setView("lessons");
      } else if (this.cart.length > 0) {
        this.setView("cart");
      }
    },
  },
}).mount("#app");
