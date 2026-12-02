import React, { memo } from 'react';
import { IconBaseProps, IconType } from 'react-icons';
import { AiOutlineSortAscending, AiOutlineSortDescending } from 'react-icons/ai';
import {
  HiArrowUturnLeft,
  HiArrowUturnRight,
  HiBold,
  HiEllipsisHorizontal,
  HiHeart,
  HiItalic,
  HiLanguage,
  HiLink,
  HiListBullet,
  HiNumberedList,
  HiOutlineAcademicCap,
  HiOutlineArchiveBox,
  HiOutlineArrowRightEndOnRectangle,
  HiOutlineBars3,
  HiOutlineBell,
  HiOutlineBugAnt,
  HiOutlineChartBar,
  HiOutlineChatBubbleLeftRight,
  HiOutlineCheck,
  HiOutlineChevronDown,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineClock,
  HiOutlineCog6Tooth,
  HiOutlineDocumentDuplicate,
  HiOutlineEnvelope,
  HiOutlineEnvelopeOpen,
  HiOutlineExclamationTriangle,
  HiOutlineEye,
  HiOutlineEyeSlash,
  HiOutlineFlag,
  HiOutlineHandThumbDown,
  HiOutlineHandThumbUp,
  HiOutlineHeart,
  HiOutlineHome,
  HiOutlineInformationCircle,
  HiOutlineLightBulb,
  HiOutlineMagnifyingGlass,
  HiOutlineMegaphone,
  HiOutlineMinusCircle,
  HiOutlineMoon,
  HiOutlineNoSymbol,
  HiOutlinePencilSquare,
  HiOutlinePlus,
  HiOutlinePrinter,
  HiOutlineQuestionMarkCircle,
  HiOutlineShare,
  HiOutlineStar,
  HiOutlineSun,
  HiOutlineUser,
  HiOutlineUserGroup,
  HiOutlineUsers,
  HiOutlineXCircle,
  HiOutlineXMark,
  HiStrikethrough,
  HiTrash,
} from 'react-icons/hi2';
import voting from './voting.svg?react';
import { LuArchive, LuArchiveRestore, LuFilter, LuFilterX } from 'react-icons/lu';

const VotingIcon: IconType = ({ size = '1em', color = 'currentColor', style, ...props }) =>
  React.createElement(voting, {
    width: size,
    height: size,
    style: { color, ...style },
    ...props,
  });

export const ICONS = {
  about: HiOutlineInformationCircle,
  add: HiOutlinePlus,
  against: HiOutlineHandThumbDown,
  alert: HiOutlineExclamationTriangle,
  announcement: HiOutlineMegaphone,
  announcements: HiOutlineMegaphone,
  approval: HiOutlineQuestionMarkCircle,
  archive: LuArchive,
  back: HiOutlineChevronLeft,
  bell: HiOutlineBell,
  bold: HiBold,
  box: HiOutlineArchiveBox,
  boxes: HiOutlineArchiveBox,
  bug: HiOutlineBugAnt,
  check: HiOutlineCheck,
  chevronDown: HiOutlineChevronDown,
  chevronRight: HiOutlineChevronRight,
  clock: HiOutlineClock,
  close: HiOutlineXMark,
  comment: HiOutlineChatBubbleLeftRight,
  comments: HiOutlineChatBubbleLeftRight,
  confirm: HiOutlineCheck,
  copy: HiOutlineDocumentDuplicate,
  day: HiOutlineSun,
  delete: HiTrash,
  discussion: HiOutlineChatBubbleLeftRight,
  edit: HiOutlinePencilSquare,
  error: HiOutlineXCircle,
  eye: HiOutlineEye,
  eyeOff: HiOutlineEyeSlash,
  filter: LuFilter,
  filterOff: LuFilterX,
  for: HiOutlineHandThumbUp,
  group: HiOutlineUsers,
  heart: HiOutlineHeart,
  heartFull: HiHeart,
  home: HiOutlineHome,
  idea: HiOutlineLightBulb,
  ideas: HiOutlineLightBulb,
  info: HiOutlineInformationCircle,
  italic: HiItalic,
  language: HiLanguage,
  link: HiLink,
  list: HiListBullet,
  logout: HiOutlineArrowRightEndOnRectangle,
  menu: HiOutlineBars3,
  message: HiOutlineEnvelope,
  messages: HiOutlineEnvelopeOpen,
  more: HiEllipsisHorizontal,
  neutral: HiOutlineMinusCircle,
  night: HiOutlineMoon,
  noSymbol: HiOutlineNoSymbol,
  numbered: HiNumberedList,
  print: HiOutlinePrinter,
  redo: HiArrowUturnRight,
  report: HiOutlineFlag,
  reports: HiOutlineFlag,
  request: HiOutlineExclamationTriangle,
  requests: HiOutlineExclamationTriangle,
  results: HiOutlineChartBar,
  room: HiOutlineAcademicCap,
  rooms: HiOutlineAcademicCap,
  settings: HiOutlineCog6Tooth,
  search: HiOutlineMagnifyingGlass,
  share: HiOutlineShare,
  star: HiOutlineStar,
  sortAsc: AiOutlineSortAscending,
  sortDesc: AiOutlineSortDescending,
  strikethrough: HiStrikethrough,
  undo: HiArrowUturnLeft,
  unarchive: LuArchiveRestore,
  updates: HiOutlineBell,
  user: HiOutlineUser,
  users: HiOutlineUserGroup,
  voting: VotingIcon,
  wild: HiOutlineLightBulb,
};

export type ICON_TYPE = keyof typeof ICONS;

interface Props extends React.SVGAttributes<SVGElement> {
  type: ICON_TYPE;
  size?: string | number;
}

const Icon: React.FC<Props> = React.forwardRef<SVGSVGElement, Props>(
  ({ type, size = '1em', className, 'aria-label': ariaLabel, ...restOfProps }, ref) => {
    if (!(type in ICONS)) return null;

    const semantic = !!ariaLabel;

    return React.createElement(ICONS[type], {
      ref,
      size,
      className: `app-icon ${className ?? ''}`,
      role: semantic ? 'img' : undefined,
      'aria-hidden': semantic ? undefined : 'true',
      'aria-label': ariaLabel,
      ...restOfProps,
    } as IconBaseProps);
  }
);

Icon.displayName = 'Icon';

export default memo(Icon);
