import React from 'react';
import { getOrgType } from '../../utils/organizations';

const OrgTypeTag = ({ type, className = '' }) => {
  const orgType = getOrgType(type);
  return <span className={`badge ${orgType.tagClass} ${className}`}>{orgType.label}</span>;
};

export default OrgTypeTag;
