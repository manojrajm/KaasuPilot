import React from 'react';
import {
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Minus, Plus, Trash2, Users } from 'lucide-react-native';

import { formatPaise } from '@/domain/money/format';
import { toPaise } from '@/domain/money/paise';
import { splitEquallyPaise, validateExactSplits } from '@/domain/split/splitMath';
import { SplitMode } from '@/domain/types';

export interface SplitFriendDraft {
  id: string;
  name: string;
  amountInput: string;
}

interface SplitToggleSectionProps {
  enabled: boolean;
  onToggleEnabled: (val: boolean) => void;
  totalPaidPaise: number;
  splitMode: SplitMode;
  onChangeSplitMode: (mode: SplitMode) => void;
  friends: SplitFriendDraft[];
  onChangeFriends: (friends: SplitFriendDraft[]) => void;
}

export function SplitToggleSection({
  enabled,
  onToggleEnabled,
  totalPaidPaise,
  splitMode,
  onChangeSplitMode,
  friends,
  onChangeFriends,
}: SplitToggleSectionProps) {
  const participantCount = Math.max(2, friends.length + 1);

  const equalResult =
    totalPaidPaise > 0
      ? splitEquallyPaise(totalPaidPaise, participantCount)
      : null;

  const exactAmountsPaise = friends.map((f) => toPaise(f.amountInput));
  const exactValidation = validateExactSplits(totalPaidPaise, exactAmountsPaise);

  const mySharePaise =
    splitMode === 'equal'
      ? equalResult?.mySharePaise ?? 0
      : exactValidation.mySharePaise;
  const receivablePaise =
    splitMode === 'equal'
      ? equalResult?.receivablePaise ?? 0
      : exactValidation.receivablePaise;

  const handleSetCount = (nextTotalPeople: number) => {
    const clampedPeople = Math.min(12, Math.max(2, nextTotalPeople));
    const targetFriendsCount = clampedPeople - 1;
    if (targetFriendsCount === friends.length) return;

    if (targetFriendsCount > friends.length) {
      const additions: SplitFriendDraft[] = [];
      for (let i = friends.length; i < targetFriendsCount; i++) {
        additions.push({
          id: `friend_${Date.now()}_${i}`,
          name: `Friend ${i + 1}`,
          amountInput: '',
        });
      }
      onChangeFriends([...friends, ...additions]);
    } else {
      onChangeFriends(friends.slice(0, targetFriendsCount));
    }
  };

  const handleUpdateFriend = (idx: number, patch: Partial<SplitFriendDraft>) => {
    const next = friends.map((f, i) => (i === idx ? { ...f, ...patch } : f));
    onChangeFriends(next);
  };

  const handleRemoveFriend = (idx: number) => {
    if (friends.length <= 1) return;
    onChangeFriends(friends.filter((_, i) => i !== idx));
  };

  return (
    <View style={styles.container}>
      <View style={styles.toggleHeader}>
        <View style={styles.toggleLeft}>
          <View style={styles.iconCircle}>
            <Users color="#00F0FF" size={16} strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.toggleTitle}>Split with friends</Text>
            <Text style={styles.toggleSub}>
              Tea breaks, lunches & shared bills (0% budget skew)
            </Text>
          </View>
        </View>

        <Switch
          value={enabled}
          onValueChange={onToggleEnabled}
          trackColor={{ false: '#1E2636', true: 'rgba(0, 240, 255, 0.35)' }}
          thumbColor={enabled ? '#00F0FF' : '#8A96AD'}
        />
      </View>

      {enabled ? (
        <View style={styles.expandedBody}>
          {/* Mode Switcher */}
          <View style={styles.modeRow}>
            <Pressable
              onPress={() => onChangeSplitMode('equal')}
              style={[
                styles.modePill,
                splitMode === 'equal' && styles.modePillActive,
              ]}>
              <Text
                style={[
                  styles.modePillText,
                  splitMode === 'equal' && styles.modePillTextActive,
                ]}>
                Equal split
              </Text>
            </Pressable>

            <Pressable
              onPress={() => onChangeSplitMode('exact')}
              style={[
                styles.modePill,
                splitMode === 'exact' && styles.modePillActive,
              ]}>
              <Text
                style={[
                  styles.modePillText,
                  splitMode === 'exact' && styles.modePillTextActive,
                ]}>
                Exact amounts
              </Text>
            </Pressable>
          </View>

          {/* Participant Counter */}
          <View style={styles.countBar}>
            <Text style={styles.countLabel}>Total people (including you)</Text>
            <View style={styles.stepper}>
              <Pressable
                onPress={() => handleSetCount(participantCount - 1)}
                disabled={participantCount <= 2}
                style={[
                  styles.stepBtn,
                  participantCount <= 2 && styles.stepBtnDisabled,
                ]}>
                <Minus color="#FFFFFF" size={14} strokeWidth={2.2} />
              </Pressable>

              <Text style={styles.countValue}>{participantCount}</Text>

              <Pressable
                onPress={() => handleSetCount(participantCount + 1)}
                disabled={participantCount >= 12}
                style={[
                  styles.stepBtn,
                  participantCount >= 12 && styles.stepBtnDisabled,
                ]}>
                <Plus color="#FFFFFF" size={14} strokeWidth={2.2} />
              </Pressable>
            </View>
          </View>

          {/* Payer Self Row */}
          <View style={styles.payerRow}>
            <Text style={styles.payerName}>You (Payer)</Text>
            <Text style={styles.payerShare}>
              Your spend: {totalPaidPaise > 0 ? formatPaise(mySharePaise) : '₹0.00'}
            </Text>
          </View>

          {/* Friend Rows */}
          <View style={styles.friendsList}>
            {friends.map((friend, idx) => {
              const equalFriendShare = equalResult?.friendSharesPaise[idx] ?? 0;

              return (
                <View key={friend.id} style={styles.friendRow}>
                  <TextInput
                    value={friend.name}
                    onChangeText={(txt) => handleUpdateFriend(idx, { name: txt })}
                    placeholder={`Friend ${idx + 1}`}
                    placeholderTextColor="#65738E"
                    style={styles.friendNameInput}
                  />

                  {splitMode === 'equal' ? (
                    <Text style={styles.friendEqualAmount}>
                      {totalPaidPaise > 0 ? formatPaise(equalFriendShare) : '₹0.00'}
                    </Text>
                  ) : (
                    <View style={styles.exactInputWrap}>
                      <Text style={styles.rupeeTiny}>₹</Text>
                      <TextInput
                        value={friend.amountInput}
                        onChangeText={(val) =>
                          handleUpdateFriend(idx, { amountInput: val })
                        }
                        placeholder="0"
                        placeholderTextColor="#65738E"
                        keyboardType="decimal-pad"
                        style={styles.exactAmountInput}
                      />
                    </View>
                  )}

                  {friends.length > 1 ? (
                    <Pressable
                      onPress={() => handleRemoveFriend(idx)}
                      hitSlop={8}
                      style={styles.removeBtn}>
                      <Trash2 color="#8A96AD" size={14} strokeWidth={2} />
                    </Pressable>
                  ) : null}
                </View>
              );
            })}
          </View>

          {/* Validation Error for Exact Mode */}
          {splitMode === 'exact' && totalPaidPaise > 0 && !exactValidation.valid ? (
            <Text style={styles.errorText}>{exactValidation.reason}</Text>
          ) : null}

          {/* Clean Accounting Summary */}
          {totalPaidPaise > 0 ? (
            <View style={styles.summaryBox}>
              <Text style={styles.summaryLine}>
                • Bank deducted:{' '}
                <Text style={styles.summaryBold}>{formatPaise(totalPaidPaise)}</Text>
              </Text>
              <Text style={styles.summaryLine}>
                • Your real expense:{' '}
                <Text style={[styles.summaryBold, { color: '#00E676' }]}>
                  {formatPaise(mySharePaise)}
                </Text>{' '}
                • Friends owe:{' '}
                <Text style={[styles.summaryBold, { color: '#00F0FF' }]}>
                  {formatPaise(receivablePaise)}
                </Text>
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#121826',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 14,
    gap: 12,
  },
  toggleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  toggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 240, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  toggleSub: {
    fontSize: 11.5,
    color: '#8A96AD',
  },
  expandedBody: {
    gap: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  modeRow: {
    flexDirection: 'row',
    backgroundColor: '#0A0E17',
    borderRadius: 10,
    padding: 3,
    gap: 4,
  },
  modePill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
  },
  modePillActive: {
    backgroundColor: 'rgba(0, 240, 255, 0.16)',
  },
  modePillText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#8A96AD',
  },
  modePillTextActive: {
    color: '#00F0FF',
  },
  countBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  countLabel: {
    fontSize: 12.5,
    color: '#C9D3E6',
    fontWeight: '600',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#1E2636',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnDisabled: {
    opacity: 0.4,
  },
  countValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    minWidth: 20,
    textAlign: 'center',
  },
  payerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 230, 118, 0.08)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  payerName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  payerShare: {
    fontSize: 13,
    fontWeight: '700',
    color: '#00E676',
    fontVariant: ['tabular-nums'],
  },
  friendsList: {
    gap: 8,
  },
  friendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#0A0E17',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  friendNameInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    color: '#FFFFFF',
    paddingVertical: 4,
  },
  friendEqualAmount: {
    fontSize: 13,
    fontWeight: '700',
    color: '#00F0FF',
    fontVariant: ['tabular-nums'],
  },
  exactInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#141B29',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 3,
    minWidth: 82,
  },
  rupeeTiny: {
    fontSize: 12.5,
    color: '#8A96AD',
    fontWeight: '600',
  },
  exactAmountInput: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
    minWidth: 50,
    paddingVertical: 2,
  },
  removeBtn: {
    padding: 4,
  },
  errorText: {
    fontSize: 12,
    color: '#FF6B61',
    fontWeight: '600',
  },
  summaryBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 10,
    padding: 10,
    gap: 3,
  },
  summaryLine: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  summaryBold: {
    fontWeight: '700',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
});
