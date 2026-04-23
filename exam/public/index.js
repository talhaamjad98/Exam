// --- DOM Elements ---
const customerForm = document.getElementById("customer-form");
const customerList = document.getElementById("customer-list");
const saveBtn = document.getElementById("save-btn");
const deleteBtn = document.getElementById("delete-btn");
const clearBtn = document.getElementById("clear-btn");

// Form inputs
const idInput = document.getElementById("customer-id");
const firstNameInput = document.getElementById("first_name");
const lastNameInput = document.getElementById("last_name");
const emailInput = document.getElementById("email");
const phoneInput = document.getElementById("phone");
const birthDateInput = document.getElementById("birth_date");

// --- Functions ---

/**
 * Fetch and display all customers
 */
async function loadCustomers() {
    try {
        const res = await fetch("/api/persons");

        if (!res.ok) {
            throw new Error("Failed to fetch data");
        }

        const data = await res.json();

        // Clear placeholder
        customerList.innerHTML = "";

        if (data.length === 0) {
            customerList.innerHTML = "<div class='placeholder-box'><p>No customers found.</p></div>";
            return;
        }

        // Create cards for each person
        data.forEach(person => {
            const div = document.createElement("div");
            div.className = "customer-card";

            // Highlight if selected
            if (idInput.value == person.id) {
                div.classList.add("selected");
            }

            // Format date if exists
            let dateStr = person.birth_date ? new Date(person.birth_date).toLocaleDateString() : "-";

            div.innerHTML = `
        <div class="card-header">
            <strong>${person.first_name} ${person.last_name}</strong>
        </div>
        <div class="card-body">
            <p>📧 ${person.email}</p>
            <p>📞 ${person.phone || "-"}</p>
            <p>🎂 ${dateStr}</p>
        </div>
      `;

            div.addEventListener("click", () => selectCustomer(person));
            customerList.appendChild(div);
        });

    } catch (err) {
        console.error(err);
        customerList.innerHTML = "<p style='color:red;'>Error loading data. Please check the backend connection.</p>";
    }
}

/**
 * Handle selecting a customer from the list
 */
function selectCustomer(person) {
    // Populate form
    idInput.value = person.id;
    firstNameInput.value = person.first_name;
    lastNameInput.value = person.last_name;
    emailInput.value = person.email;
    phoneInput.value = person.phone || "";

    // Format date for input type="date" (YYYY-MM-DD)
    if (person.birth_date) {
        const date = new Date(person.birth_date);
        const yyyy = date.getFullYear();
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const dd = String(date.getDate()).padStart(2, '0');
        birthDateInput.value = `${yyyy}-${mm}-${dd}`;
    } else {
        birthDateInput.value = "";
    }

    // Update UI state
    saveBtn.textContent = "Update Customer";
    deleteBtn.hidden = false;

    // Refresh list to show selection highlight
    loadCustomers();
}

/**
 * Validate form fields before submission
 */
function validateForm() {
    let isValid = true;
    const errors = [];

    // Clear previous error styles
    const inputs = [firstNameInput, lastNameInput, emailInput, phoneInput, birthDateInput];
    inputs.forEach(input => {
        input.style.borderColor = "";
        const errorLabel = input.parentElement.querySelector(".error-message");
        if (errorLabel) errorLabel.remove();
    });

    function showError(input, message) {
        isValid = false;
        input.style.borderColor = "#dc3545";
        const msg = document.createElement("span");
        msg.className = "error-message";
        msg.textContent = message;
        msg.style.color = "#dc3545";
        msg.style.fontSize = "0.8rem";
        msg.style.marginTop = "0.2rem";
        input.parentElement.appendChild(msg);
    }

    // Name checks (letters and spaces only)
    const nameRegex = /^[A-Za-z\s]+$/;
    
    if (!firstNameInput.value.trim()) {
        showError(firstNameInput, "First name is required");
    } else if (!nameRegex.test(firstNameInput.value.trim())) {
        showError(firstNameInput, "Digits and special characters are not allowed in names");
    }

    if (!lastNameInput.value.trim()) {
        showError(lastNameInput, "Last name is required");
    } else if (!nameRegex.test(lastNameInput.value.trim())) {
        showError(lastNameInput, "Digits and special characters are not allowed in names");
    }
    
    // Email check
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailInput.value.trim()) {
        showError(emailInput, "Email is required");
    } else if (!emailRegex.test(emailInput.value.trim())) {
        showError(emailInput, "Please enter a valid email address");
    }

    // Phone check (numbers only)
    const phoneRegex = /^[0-9+\s-()]+$/;
    if (phoneInput.value.trim() && !phoneRegex.test(phoneInput.value.trim())) {
        showError(phoneInput, "Phone number should only contain digits and standard symbols (+, -, etc.)");
    }

    // Birth date check (not in future)
    if (birthDateInput.value) {
        const selectedDate = new Date(birthDateInput.value);
        const today = new Date();
        if (selectedDate > today) {
            showError(birthDateInput, "Birth date cannot be in the future");
        }
    }

    return isValid;
}

/**
 * Handle form submission (Create or Update)
 */
async function handleFormSubmit(e) {
    e.preventDefault();

    // Run validation first
    if (!validateForm()) {
        return;
    }

    const id = idInput.value;
    const customerData = {
        first_name: firstNameInput.value.trim(),
        last_name: lastNameInput.value.trim(),
        email: emailInput.value.trim(),
        phone: phoneInput.value.trim() || null,
        birth_date: birthDateInput.value || null
    };

    const url = id ? `/api/persons/${id}` : "/api/persons";
    const method = id ? "PUT" : "POST";

    try {
        saveBtn.disabled = true;
        const originalBtnText = saveBtn.textContent;
        saveBtn.textContent = "Processing...";

        const res = await fetch(url, {
            method: method,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(customerData)
        });

        const result = await res.json();

        if (!res.ok) {
            throw new Error(result.error || "Operation failed");
        }

        console.log("Success:", result);
        resetForm();
        await loadCustomers();
        alert(id ? "Customer updated successfully!" : "Customer added successfully!");

    } catch (err) {
        console.error(err);
        alert("Error: " + err.message);
    } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = id ? "Update Customer" : "Save Customer";
    }
}

/**
 * Handle deleting a customer
 */
async function handleDelete(e) {
    // Prevent any potential form submission if button is inside form
    if (e) e.preventDefault();

    const id = idInput.value;
    if (!id) {
        alert("Please select a customer to delete first.");
        return;
    }

    if (!confirm(`Are you sure you want to delete the record for ${firstNameInput.value} ${lastNameInput.value}?`)) {
        return;
    }

    try {
        // deleteBtn.disabled = true;
        const originalText = deleteBtn.textContent;
        deleteBtn.textContent = "Deleting...";

        const res = await fetch(`/api/persons/${id}`, {
            method: "DELETE"
        });

        const result = await res.json();

        if (!res.ok) {
            throw new Error(result.error || "Failed to delete customer");
        }

        console.log("Deleted:", result);
        alert("Customer deleted successfully!");
        resetForm();
        await loadCustomers();

    } catch (err) {
        console.error("Delete error:", err);
        alert("Error deleting record: " + err.message);
    } finally {
        //deleteBtn.disabled = false;
        deleteBtn.textContent = "Delete Record";
    }
}

/**
 * Reset form to blank state
 */
function resetForm() {
    idInput.value = "";
    customerForm.reset();
    saveBtn.textContent = "Save Customer";
    deleteBtn.hidden = true;

    // Refresh list to clear selection highlight
    loadCustomers();
}

// --- Event Listeners ---

customerForm.addEventListener("submit", handleFormSubmit);
deleteBtn.addEventListener("click", handleDelete);
clearBtn.addEventListener("click", (e) => {
    e.preventDefault(); // Prevent default reset behavior to handle logic customly
    resetForm();
});

// Run on page load
loadCustomers();