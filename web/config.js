/* Google sign-in for the web app. These are public identifiers, not secrets:
   the OAuth client only accepts sign-ins from this site's address, and the API key
   is limited to this site and the Google Picker API. See README › "Google Cloud setup". */
window.SC_CONFIG = {
  clientId: '',   // OAuth client ID, ends in .apps.googleusercontent.com
  apiKey: '',     // API key (for the Google Picker)
  appId: ''       // Google Cloud project number (digits only)
};
