import { notFound } from 'next/navigation';
import ProtectedPage from '@/components/ProtectedPage';
import { fetchSetupById } from '@/lib/setups';
import CalculatorShell from '../../CalculatorShell';
import SetupEditor from '../../SetupEditor';

export default async function EditSetupPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const setup = await fetchSetupById(id);

  if (!setup) notFound();

  return (
    <ProtectedPage>
      <CalculatorShell
        header={<h1 className="text-2xl font-bold text-white">Edit Setup</h1>}
      >
        <SetupEditor setup={setup} />
      </CalculatorShell>
    </ProtectedPage>
  );
}
