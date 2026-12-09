import { Image } from 'react-native';
import { IconBubble } from '@/components/Icon';
import { radius, useTheme } from '@/theme';
import type { Asset } from '@/types/api';
import { typeIcon } from '@/utils/assetIcons';
import {
  firstImageUri,
  hasPdfAttachment,
  type AssetAttachment,
} from '@/utils/assetMedia';

const SIZES = {
  sm: 36,
  md: 44,
  lg: 56,
} as const;

type Props = {
  typeKey: string;
  attachments?: AssetAttachment[] | Asset['attachments'];
  size?: keyof typeof SIZES;
  tone?: 'primary' | 'accent' | 'muted' | 'danger' | 'success' | 'surface';
};

/**
 * List/detail avatar: captured image when present, else PDF mark, else type icon.
 * No separate icon picker — media itself is the face of the asset.
 */
export function AssetThumb({
  typeKey,
  attachments,
  size = 'sm',
  tone = 'primary',
}: Props) {
  const { colors } = useTheme();
  const box = SIZES[size];
  const imageUri = firstImageUri(attachments);

  if (imageUri) {
    return (
      <Image
        source={{ uri: imageUri }}
        style={{
          width: box,
          height: box,
          borderRadius: radius.md,
          backgroundColor: colors.surfaceContainerHigh,
          borderWidth: 1,
          borderColor: colors.border,
        }}
        resizeMode="cover"
      />
    );
  }

  if (hasPdfAttachment(attachments)) {
    return <IconBubble name="picture-as-pdf" size={size} tone={tone} />;
  }

  return <IconBubble name={typeIcon(typeKey)} size={size} tone={tone} />;
}
