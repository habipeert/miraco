<script type="module">
  // Import the functions you need from the SDKs you need
  import { initializeApp } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-app.js";
  import { getAnalytics } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-analytics.js";
  // TODO: Add SDKs for Firebase products that you want to use
  // https://firebase.google.com/docs/web/setup#available-libraries

  // Your web app's Firebase configuration
  // For Firebase JS SDK v7.20.0 and later, measurementId is optional
  const firebaseConfig = {
    apiKey: "AIzaSyBkj9gn2wcPaupQyP-R_xfSHZfCc0ukCqI",
    authDomain: "miraco-3978e.firebaseapp.com",
    projectId: "miraco-3978e",
    storageBucket: "miraco-3978e.firebasestorage.app",
    messagingSenderId: "72272712905",
    appId: "1:72272712905:web:2be0ceb0f8b2d9963ea918",
    measurementId: "G-YNL4Z1QJ7N"
  };

  // Initialize Firebase
  const app = initializeApp(firebaseConfig);
  const analytics = getAnalytics(app);
</script>