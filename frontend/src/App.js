// ============================================================
// App.js — Root component
// Wraps app in Redux Provider
// Google Inter font loaded globally (as per assignment spec)
// ============================================================

import { Provider } from "react-redux";
import store from "./redux/store";
import HomePage from "./Pages/HomePage";

function App() {
  return (
    <Provider store={store}>
      <HomePage />
    </Provider>
  );
}

export default App;