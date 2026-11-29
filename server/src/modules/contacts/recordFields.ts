import { DbExecutor, executeSql, queryOne } from '../../core/database';
import { AppError } from '../../core/errors';
import { ActorContext, assertCanAccessOwner, assertCanAssignOwner } from '../../policies/scopePolicy';
import {listCustomFieldDefinitions, validateCustomFieldValues, syncCustomFieldValueRows} from '../custom-fields/customFieldsService';
import {isValidBDPhone, normalizeBDPhone, normalizeEmail, isValidEmail} from '../../utils/identity';
import {normalizeDecimalString} from '../../utils/datesAndMoney';

export async function updateExtendedFields(conn:DbExecutor,actor:ActorContext,type:'contact'|'company',id:string,existing:any,body:any) {
  const fields:Record<string,string> = type==='contact' ? {notes:'notes',department:'department',relationshipRole:'relationship_role',companyId:'company_id',ownerId:'owner_id'} : {phone:'phone',email:'email',notes:'notes',accountTier:'account_tier',employeeCount:'employee_count',annualRevenueBDT:'annual_revenue_bdt',ownerId:'owner_id'};
  const setters:string[]=[],values:any[]=[];
  for (const [key,column] of Object.entries(fields)) {
    if (!(key in body)) continue;
    let value=body[key]===null?null:String(body[key]).trim();
    if (key==='ownerId') {if(!value)throw AppError.validation('Choose an owner.');assertCanAssignOwner(actor,value);}
    if (key==='companyId' && value) {const company=await queryOne<any>(conn,'SELECT id,name,owner_id FROM companies WHERE id = ? AND deleted_at IS NULL',[value]);if(!company)throw AppError.notFound('Company not found.');assertCanAccessOwner(actor,company.owner_id);setters.push('company_name = ?');values.push(company.name);}
    if (key==='relationshipRole' && value && !['Decision Maker','Champion','Technical Evaluator','Financial Buyer','Stakeholder'].includes(value))throw AppError.validation('Choose a valid relationship role.');
    if (key==='accountTier' && value && !['Enterprise','Mid-Market','SMB'].includes(value))throw AppError.validation('Choose a valid account tier.');
    if (key==='phone' && value) {if(!isValidBDPhone(value))throw AppError.validation('Enter a valid Bangladesh phone number.');value=normalizeBDPhone(value);}
    if (key==='email' && value) {if(!isValidEmail(value))throw AppError.validation('Enter a valid email address.');value=normalizeEmail(value);}
    if (key==='annualRevenueBDT' && value) {value=normalizeDecimalString(value);if(value.startsWith('-'))throw AppError.validation('Revenue must be non-negative.');}
    setters.push(`${column} = ?`);values.push(value || null);
  }
  if (body.customFields !== undefined) {
    const previous=typeof existing.custom_fields_json==='string'?JSON.parse(existing.custom_fields_json):existing.custom_fields_json||{};
    const defs=await listCustomFieldDefinitions(conn,type);
    const checked=validateCustomFieldValues(defs,type,{...previous,...body.customFields},false);
    if(Object.keys(checked.fieldErrors).length)throw AppError.validation('Check the custom fields.',checked.fieldErrors);
    setters.push('custom_fields_json = ?');values.push(JSON.stringify(checked.normalized));
    await syncCustomFieldValueRows(conn,type,id,defs,checked.normalized);
  }
  if(setters.length)await executeSql(conn,`UPDATE ${type==='contact'?'contacts':'companies'} SET ${setters.join(', ')} WHERE id = ?`,[...values,id]);
}
