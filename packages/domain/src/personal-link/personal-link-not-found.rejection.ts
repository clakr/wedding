import * as Domain from "@alchemy.run/domain";

export class PersonalLinkNotFound extends Domain.Rejection(
  "PersonalLinkNotFound",
  {},
  { httpApiStatus: 404, description: "No Invitation opens with this Personal link code." },
) {}
