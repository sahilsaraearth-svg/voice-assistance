import { Route, Switch } from "wouter";
import { AssistantPage } from "./pages/AssistantPage";
import { SettingsPage } from "./pages/SettingsPage";

export default function App() {
  return (
    <Switch>
      <Route path="/" component={AssistantPage} />
      <Route path="/settings" component={SettingsPage} />
      <Route>
        <AssistantPage />
      </Route>
    </Switch>
  );
}
