import React, { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StatusBar, StyleSheet } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { useMerchantContext } from '../../context/merchant_context';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import CampaignCard from '../../Component/CampaignCard';
import Loader from '../../Component/Loader';
import EmptyState from '../../Component/EmptyState';
import colors from '../../Utils/colors';

const CampaignListScreen = props => {
  const {
    FetchMerchantCampaigns,
    campaigns_array,
    campaigns_loading,
    ToggleCampaignStatus,
  } = useMerchantContext();
  const { theme } = useBasicContext();
  const t = theme || colors;
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      FetchMerchantCampaigns(props);
    }, []),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await FetchMerchantCampaigns(props);
    setRefreshing(false);
  };

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />
      <CustomHeader
        title="Campaigns"
        subtitle="MANAGE COUPONS"
        rightIcon="add"
        onRightPress={() =>
          props.navigation.navigate('AddEditCampaignScreen', { campaign: null })
        }
      />

      {campaigns_loading && !refreshing ? (
        <Loader />
      ) : (
        <FlatList
          data={campaigns_array}
          keyExtractor={item => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.gold]}
              tintColor={colors.gold}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="pricetag-outline"
              title="No Campaigns Yet"
              subtitle="Create your first coupon campaign to attract nearby customers."
              actionTitle="Create Campaign"
              onAction={() =>
                props.navigation.navigate('AddEditCampaignScreen', { campaign: null })
              }
            />
          }
          renderItem={({ item }) => (
            <CampaignCard
              item={item}
              onEdit={c =>
                props.navigation.navigate('AddEditCampaignScreen', { campaign: c })
              }
              onToggleStatus={(c, nextStatus) =>
                ToggleCampaignStatus(c.id, nextStatus, props)
              }
            />
          )}
        />
      )}
    </LinearGradient>
  );
};

export default CampaignListScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: { paddingBottom: 100, flexGrow: 1 },
});
