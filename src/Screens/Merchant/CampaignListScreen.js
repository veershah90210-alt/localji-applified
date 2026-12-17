import React, { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StatusBar, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { useMerchantContext } from '../../context/merchant_context';
import { useLoginContext } from '../../context/login_context';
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
    merchant_profile,
  } = useMerchantContext();
  const { user_info } = useLoginContext();
  const { theme } = useBasicContext();
  const t = theme || colors;
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);

  const canManageCampaigns = Boolean(
    merchant_profile?.is_owner ||
      merchant_profile?.can_manage_campaigns ||
      user_info?.merchant?.is_owner ||
      user_info?.merchant?.can_manage_campaigns,
  );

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
        subtitle={
          !merchant_profile
            ? 'BUSINESS SETUP REQUIRED'
            : canManageCampaigns
            ? 'MANAGE COUPONS'
            : 'VIEW COUPONS (READ-ONLY)'
        }
        rightIcon={canManageCampaigns ? 'add' : undefined}
        onRightPress={
          canManageCampaigns
            ? () => props.navigation.navigate('AddEditCampaignScreen', { campaign: null })
            : undefined
        }
      />

      {campaigns_loading && !refreshing ? (
        <Loader />
      ) : (
        <FlatList
          data={campaigns_array}
          keyExtractor={item => String(item.id)}
          contentContainerStyle={[styles.listContent, { paddingBottom: 110 + insets.bottom, flexGrow: 1 }]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[t.gold]}
              tintColor={t.gold}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="pricetag-outline"
              title="No Campaigns Yet"
              subtitle={
                canManageCampaigns
                  ? 'Create your first coupon campaign to attract nearby customers.'
                  : 'No active campaigns yet. Only owners or managers can create campaigns.'
              }
              actionTitle={canManageCampaigns ? 'Create Campaign' : undefined}
              onAction={
                canManageCampaigns
                  ? () => props.navigation.navigate('AddEditCampaignScreen', { campaign: null })
                  : undefined
              }
            />
          }
          renderItem={({ item }) => (
            <CampaignCard
              item={item}
              canManage={canManageCampaigns}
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
