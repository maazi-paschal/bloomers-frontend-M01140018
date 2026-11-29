const { createApp } = Vue;

createApp({
  // data properties for the vue instance
  data() {
    return {
      apiBaseUrl: "http://localhost:3000",
      lessons: [],
      cart: [],
      showCart: false,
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
      return (
        this.cart.length > 0 && this.isNameValid && this.isPhoneValid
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

    // method to validate and stage the checkout payload before API submission
    submitCheckout() {
      this.checkoutSubmitted = true;
      this.checkoutMessage = "";

      if (!this.isCheckoutValid) {
        return;
      }

      const orderPayload = {
        name: this.customerName.trim(),
        countryCode: this.countryCode,
        phone: this.customerPhone.trim(),
        fullPhone: `${this.countryCode} ${this.customerPhone.trim()}`,
        lessonIDs: this.cart.map((item) => item.id),
        spaces: this.totalCartSpaces,
        totalPrice: this.cartTotalPrice,
      };

      console.log("Validated checkout payload:", orderPayload);
      this.checkoutMessage =
        "Details validated! Ready for order submission in the next step.";
    },
  },
}).mount("#app");
