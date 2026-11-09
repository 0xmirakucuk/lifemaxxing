import { goBack } from '../../../services/nav';
import { useLocalSearchParams } from 'expo-router';
import { AreaForm } from '../../../components/AreaForm';
import { EmptyState, Screen, ScreenHeader } from '../../../components/ui';
import { getArea, updateArea } from '../../../db/repos/areas';
import { toast } from '../../../stores/ui';

export default function EditArea() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const area = getArea(id);
  if (!area) {
    return (
      <Screen>
        <ScreenHeader title="Edit area" />
        <EmptyState title="Area not found" />
      </Screen>
    );
  }
  return (
    <Screen keyboard>
      <ScreenHeader title="Edit Life Area" />
      <AreaForm
        initial={{ name: area.name, description: area.description, color: area.color, icon: area.icon, cover: area.cover }}
        submitLabel="Save changes"
        onSubmit={(v) => {
          updateArea(id, v);
          toast('Saved', 'success');
          goBack();
        }}
      />
    </Screen>
  );
}
