// Owner-approved boundaries; equipment and zone policies remain independent.
const SEA_POLICY = {
  "SG-0112": {
    "automatic": ["calm", "slight"],
    "manual": ["calm", "slight", "moderate"]
  },
  "SG-0113": {
    "automatic": ["calm", "slight"],
    "manual": ["calm", "slight", "moderate"]
  },
  "SG-0114": {
    "automatic": ["calm", "slight"],
    "manual": ["calm", "slight", "moderate"]
  },
  "SG-0116": {
    "automatic": ["calm", "slight"],
    "manual": ["calm", "slight", "moderate"]
  },
  "SG-0118": {
    "automatic": ["calm", "slight"],
    "manual": ["calm", "slight", "moderate"]
  },
  "SG-0079": {
    "automatic": ["calm", "slight", "moderate"],
    "manual": ["calm", "slight", "moderate"]
  },
  "SG-0123": {
    "automatic": ["calm", "slight"],
    "manual": ["calm", "slight", "moderate"]
  },
  "SG-0201": {
    "automatic": ["calm", "slight"],
    "manual": ["calm", "slight", "moderate"]
  },
  "SG-0206": {
    "automatic": ["calm", "slight", "moderate"],
    "manual": ["calm", "slight", "moderate"]
  },
  "SG-0209": {
    "automatic": ["calm", "slight", "moderate"],
    "manual": ["calm", "slight", "moderate", "rough"]
  },
  "SG-0214": {
    "automatic": ["calm", "slight", "moderate"],
    "manual": ["calm", "slight", "moderate", "rough"]
  },
  "SG-0219": {
    "automatic": ["calm", "slight", "moderate"],
    "manual": ["calm", "slight", "moderate", "rough"]
  },
  "SG-0228": {
    "automatic": ["calm", "slight"],
    "manual": ["calm", "slight", "moderate"]
  },
  "SG-0229": {
    "automatic": ["calm", "slight"],
    "manual": ["calm", "slight", "moderate"]
  },
  "deck_jacks": {
    "automatic": ["calm", "slight"],
    "manual": ["calm", "slight", "moderate"]
  },
  "SG-0246": {
    "automatic": ["calm", "slight"],
    "manual": ["calm", "slight", "moderate"]
  },
  "SG-0251": {
    "automatic": ["calm", "slight"],
    "manual": ["calm", "slight", "moderate"]
  },
  "SG-0248": {
    "automatic": ["calm", "slight"],
    "manual": ["calm", "slight"]
  },
  "deck_jump": {
    "automatic": ["calm", "slight"],
    "manual": ["calm", "slight"]
  },
  "SG-0247": {
    "automatic": ["calm", "slight"],
    "manual": ["calm", "slight"]
  },
  "deck_jog": {
    "automatic": ["calm", "slight"],
    "manual": ["calm", "slight"]
  },
  "deck_run": {
    "automatic": ["calm", "slight"],
    "manual": ["calm", "slight"]
  },
  "deck_burpee": {
    "automatic": ["calm", "slight"],
    "manual": ["calm", "slight"]
  },
  "SG-0218": {
    "automatic": ["calm", "slight"],
    "manual": ["calm", "slight"]
  }
};
export function ownerSeaPolicy(id, manual = false) {
  if(['ex_side_plank','SG-0175','SG-0176','SG-0177'].includes(id))return manual?['calm','slight','moderate']:['calm'];
  if(id==='deck_ladder_climb')return ['calm'];
  return SEA_POLICY[id]?.[manual ? "manual" : "automatic"] ?? null;
}
