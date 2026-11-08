import { router } from 'expo-router';
import { AreaForm } from '../../components/AreaForm';
import { Screen, ScreenHeader } from '../../components/ui';
import { createArea, listAreas } from '../../db/repos/areas';
import { toast } from '../../stores/ui';
import { AREA_COLORS } from '../../theme/tokens';
import { COVERS } from '../../components/Illustration';

export default function NewArea() {
  const n = listAreas(true).length;
  return (
    <Screen keyboard>
      <ScreenHeader title="New Life Area" />
      <AreaForm
        initial={{ name: '', description: '', color: AREA_COLORS[n % AREA_COLORS.length], icon: 'sparkles-outline', cover: COVERS[n % COVERS.length].key }}
        submitLabel="Create area"
        onSubmit={(v) => {
          const a = createArea(v);
          toast('Life Area created', 'success');
          router.replace(`/area/${a.id}`);
        }}
      />
    </Screen>
  );
}
