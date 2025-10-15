import { initializeApp } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-app.js";
import { getAuth, signInWithPopup, GoogleAuthProvider, FacebookAuthProvider  } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-auth.js";
  const firebaseConfig = {
    apiKey: "AIzaSyA2vWXplcZr0_malKIi9ugcyKdabCRwNNs",
    authDomain: "user-authentication-75329.firebaseapp.com",
    projectId: "user-authentication-75329",
    storageBucket: "user-authentication-75329.firebasestorage.app",
    messagingSenderId: "177476083708",
    appId: "1:177476083708:web:1edb4bf811e038bbd61c79"
  };

  
  const app = initializeApp(firebaseConfig);
  const auth = getAuth();
  auth.languageCode = 'en';
  const provider = new GoogleAuthProvider();

  const googleButton = document.getElementById('google_button');
  googleButton.addEventListener('click', function(){
    signInWithPopup(auth, provider)
    .then((result) => {
        const credential = GoogleAuthProvider.credentialFromResult(result);
        
        const user = result.user;

        console.log(user);
        window.location.href = "../index.html";
   
    }).catch((error) => {
        const errorCode = error.code;
        const errorMessage = error.message;
        

    });
    
  })

// Initialize Facebook provider
const fbProvider = new FacebookAuthProvider();

// Facebook login button
const facebookButton = document.getElementById('facebook_button');
facebookButton.addEventListener('click', () => {
    signInWithPopup(auth, fbProvider)
        .then((result) => {
            // Access token
            const credential = FacebookAuthProvider.credentialFromResult(result);
            const accessToken = credential.accessToken;

            // Logged-in user info
            const user = result.user;
            console.log(user);

            // Redirect after login
            window.location.href = "../index.html";
        })
        .catch((error) => {
            const errorCode = error.code;
            const errorMessage = error.message;
            console.error("Facebook login error:", errorCode, errorMessage);
        });
});
export default login;