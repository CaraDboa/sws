// Carrega Firebase v8 (compatível com GitHub Pages)
document.write('<script src="https://www.gstatic.com/firebasejs/8.10.0/firebase-app.js"></script>');
document.write('<script src="https://www.gstatic.com/firebasejs/8.10.0/firebase-database.js"></script>');

// Config do seu Firebase
const firebaseConfig = {
  apiKey: "AIzaSyuwrITGS5U7RSbIfOUVSho5XPJ1MmXR",
  authDomain: "horarios-eetepa.firebaseapp.com",
  databaseURL: "https://horarios-eetepa-default-rtdb.firebaseio.com",
  projectId: "horarios-eetepa",
  storageBucket: "horarios-eetepa.appspot.com",
  messagingSenderId: "355220635460",
  appId: "1:355220635460:web:5e277a751c08e35eed11",
};

// Inicia Firebase quando terminar de carregar
window.addEventListener("load", () => {
  firebase.initializeApp(firebaseConfig);
  window.db = firebase.database();
  console.log("🔥 Firebase carregado com sucesso!");
});