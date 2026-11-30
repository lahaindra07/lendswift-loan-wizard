import { WizardContainer, WizardProvider } from './components/wizard';

function App() {
  return (
    <WizardProvider>
      <WizardContainer />
    </WizardProvider>
  );
}

export default App;
