import type { Handler } from './handlers/ctx';
import * as G from './handlers/guardian';
import * as K from './handlers/kid';
import * as A from './handlers/admin';
import * as P from './handlers/publicApi';

export const handlers: Record<string, Handler> = {
  // público
  publicCatalog: P.publicCatalogOp, communityInfo: P.communityInfo, kidRedeemCode: K.kidRedeemCode,
  // adulto
  guardianMe: G.guardianMe, guardianAcceptConsent: G.guardianAcceptConsent, childCreate: G.childCreate, childUpdate: G.childUpdate,
  childDelete: G.childDelete, childLinkCode: G.childLinkCode, childOpenSession: G.childOpenSession, childRevokeSessions: G.childRevokeSessions,
  childActivity: G.childActivity, childExport: G.childExport, guardianApprovals: G.guardianApprovals, guardianResolveApproval: G.guardianResolveApproval,
  guardianAudit: G.guardianAudit, guardianDeleteAll: G.guardianDeleteAll,
  // niño
  kidState: K.kidState, kidPing: K.kidPing, kidSaveAvatar: K.kidSaveAvatar, kidCompleteGame: K.kidCompleteGame, kidFindHidden: K.kidFindHidden,
  kidOpenEgg: K.kidOpenEgg, kidMissionStep: K.kidMissionStep,
  // administración de kids
  adminOverview: A.adminOverview, adminSaveContent: A.adminSaveContent, adminSetActive: A.adminSetActive, adminDeleteContent: A.adminDeleteContent, adminSetFlag: A.adminSetFlag,
};
