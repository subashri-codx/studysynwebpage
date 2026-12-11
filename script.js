
// Select all navigation links
const navLinks = document.querySelectorAll(".nav-link");

// Select all page sections
const pages = document.querySelectorAll(".page");

// Add click event to every navigation link
navLinks.forEach(function(link) {

    link.addEventListener("click", function(event) {

        // Prevent page reload
        event.preventDefault();

        // Get the selected page name
        const pageName = link.dataset.page;

        // Remove active class from all links
        navLinks.forEach(function(item) {
            item.classList.remove("active");
        });

        // Remove active class from all pages
        pages.forEach(function(page) {
            page.classList.remove("active");
        });

        // Highlight selected navigation link
        link.classList.add("active");

        // Display the selected page
        document.getElementById(pageName)
                .classList.add("active");

        // Update the heading
        document.querySelector(".topbar h1")
                .textContent = link.textContent;

    });

});
