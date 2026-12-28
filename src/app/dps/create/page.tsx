import type { Metadata } from 'next';
import CalculatorShell from '../CalculatorShell';
import SetupEditor from '../SetupEditor';

export const metadata: Metadata = { title: 'Create Setup - OSRS' };

export default function CreateSetupPage() {
  return (
    <CalculatorShell
      header={
        <>
          <h1 className="text-2xl font-bold text-white">Create Setup</h1>
          <p className="mt-0.5 text-sm text-zinc-500">
            Pick your gear and a monster, then give your setup a name and save
            it.
          </p>
        </>
      }
    >
      <SetupEditor />
    </CalculatorShell>
  );
}
