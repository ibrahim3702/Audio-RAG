/** @type {import('tailwindcss').Config} */
export default {
    content: ["./index.html", "./src/**/*.{js,jsx}"],
    theme: {
        extend: {
            colors: {
                accent: {
                    100: "#E4E8F3",
                    500: "#5C6C8A",
                    600: "#4E5D79"
                }
            }
        }
    },
    plugins: []
};
