// Bridge actions shared with the mediator origin only: check_share.
// Blessing's site checks a proposed split and returns only yes/no and a hash.
import { registerCheckShare } from "../check-share.js";
export const registerActions = (actions) => registerCheckShare(actions);
