import {TabList, TabListProps, Tabs, TabSlot, TabTrigger, TabTriggerSlotProps} from 'expo-router/ui';

export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList style={{ display: 'none' }}>
        <TabTrigger name="explore" href="/jogo" />
      </TabList>
    </Tabs>
  );
}
