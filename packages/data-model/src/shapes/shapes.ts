// Generated from shapes/*.ttl by scripts/generate-shapes.mjs - DO NOT EDIT.
// Regenerate from packages/data-model: node scripts/generate-shapes.mjs

/**
 * Turtle source of every SHACL shapes document, keyed by its file stem in
 * shapes/ ("common" holds the shared support shapes the resource shapes
 * reference via sh:node).
 */
export const SHAPES_TURTLE = {
  "access-request": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.
@prefix odrl: <http://www.w3.org/ns/odrl/2/>.

mshape:AccessRequestShape a sh:NodeShape;
    sh:targetClass odrl:Request;
    sh:closed true.
_:n3-0 sh:path rdf:type;
    sh:hasValue odrl:Request.
mshape:AccessRequestShape sh:property _:n3-0.
_:n3-1 sh:path dcterms:description;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:AccessRequestShape sh:property _:n3-1.
_:n3-2 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:AccessRequestShape sh:property _:n3-2.
_:n3-3 sh:path odrl:assignee;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:AccessRequestShape sh:property _:n3-3.
_:n3-4 sh:path odrl:assigner;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:AccessRequestShape sh:property _:n3-4.
_:n3-5 sh:path odrl:permission;
    sh:minCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PermissionShape.
mshape:AccessRequestShape sh:property _:n3-5.
_:n3-6 sh:path schema:identifier;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:AccessRequestShape sh:property _:n3-6.
_:n3-7 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:AccessRequestShape sh:property _:n3-7.
`,
  "address-record": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.
@prefix odrl: <http://www.w3.org/ns/odrl/2/>.
@prefix prov: <http://www.w3.org/ns/prov#>.
@prefix locn: <http://www.w3.org/ns/locn#>.

mshape:AddressRecordShape a sh:NodeShape;
    sh:targetClass locn:Address;
    sh:closed true.
_:n3-8 sh:path rdf:type;
    sh:hasValue locn:Address.
mshape:AddressRecordShape sh:property _:n3-8.
_:n3-9 sh:path rdf:type;
    sh:hasValue schema:PostalAddress.
mshape:AddressRecordShape sh:property _:n3-9.
_:n3-10 sh:path dcterms:modified;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:AddressRecordShape sh:property _:n3-10.
_:n3-11 sh:path locn:fullAddress;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:AddressRecordShape sh:property _:n3-11.
_:n3-12 sh:path locn:locatorDesignator;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:AddressRecordShape sh:property _:n3-12.
_:n3-13 sh:path locn:locatorName;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:AddressRecordShape sh:property _:n3-13.
_:n3-14 sh:path locn:postCode;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:AddressRecordShape sh:property _:n3-14.
_:n3-15 sh:path locn:postName;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:AddressRecordShape sh:property _:n3-15.
_:n3-16 sh:path locn:thoroughfare;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:AddressRecordShape sh:property _:n3-16.
_:n3-17 sh:path odrl:hasPolicy;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:AddressRecordShape sh:property _:n3-17.
_:n3-18 sh:path prov:generatedAtTime;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:AddressRecordShape sh:property _:n3-18.
_:n3-19 sh:path prov:invalidatedAtTime;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:AddressRecordShape sh:property _:n3-19.
_:n3-20 sh:path prov:wasDerivedFrom;
    sh:nodeKind sh:IRI.
mshape:AddressRecordShape sh:property _:n3-20.
_:n3-21 sh:path schema:addressCountry;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^([A-Z]{2})$".
mshape:AddressRecordShape sh:property _:n3-21.
_:n3-22 sh:path schema:addressLocality;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:AddressRecordShape sh:property _:n3-22.
_:n3-23 sh:path schema:addressRegion;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^([A-Z]{2})$".
mshape:AddressRecordShape sh:property _:n3-23.
_:n3-24 sh:path schema:postalCode;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^([0-9]{5}(-[0-9]{4})?)$".
mshape:AddressRecordShape sh:property _:n3-24.
_:n3-25 sh:path schema:streetAddress;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:AddressRecordShape sh:property _:n3-25.
_:n3-26 sh:path schema:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:AddressRecordShape sh:property _:n3-26.
_:n3-27 sh:path rdf:type.
_:n3-28 rdf:first schema:PostalAddress;
    rdf:rest _:n3-29.
_:n3-29 rdf:first locn:Address;
    rdf:rest rdf:nil.
_:n3-27 sh:in _:n3-28.
mshape:AddressRecordShape sh:property _:n3-27.
`,
  "adverse-action-notice": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.
@prefix fibo-fbc-dae-dbt: <https://spec.edmcouncil.org/fibo/ontology/FBC/DebtAndEquities/Debt/>.

mshape:AdverseActionNoticeShape a sh:NodeShape;
    sh:targetClass mort:AdverseActionNotice;
    sh:closed true.
_:n3-30 sh:path rdf:type;
    sh:hasValue mort:AdverseActionNotice.
mshape:AdverseActionNoticeShape sh:property _:n3-30.
_:n3-31 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:AdverseActionNoticeShape sh:property _:n3-31.
_:n3-32 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:AdverseActionNoticeShape sh:property _:n3-32.
_:n3-33 sh:path schema:description;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:AdverseActionNoticeShape sh:property _:n3-33.
_:n3-34 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:AdverseActionNoticeShape sh:property _:n3-34.
_:n3-35 sh:path mort:adverseActionReason;
    sh:minCount 1;
    sh:maxCount 4;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:AdverseActionNoticeShape sh:property _:n3-35.
_:n3-36 sh:path mort:scoreDisclosure;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:ScoreDisclosureShape.
mshape:AdverseActionNoticeShape sh:property _:n3-36.
_:n3-37 sh:path fibo-fbc-dae-dbt:hasBorrower;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:AdverseActionNoticeShape sh:property _:n3-37.
`,
  "agent-profile": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix foaf: <http://xmlns.com/foaf/0.1/>.

mshape:AgentProfileShape a sh:NodeShape;
    sh:targetClass foaf:PersonalProfileDocument;
    sh:closed true.
_:n3-38 sh:path rdf:type;
    sh:hasValue foaf:PersonalProfileDocument.
mshape:AgentProfileShape sh:property _:n3-38.
_:n3-39 sh:path foaf:primaryTopic;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:AgentShape.
mshape:AgentProfileShape sh:property _:n3-39.
`,
  "allergy-intolerance": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix fhir: <http://hl7.org/fhir/>.

mshape:AllergyIntoleranceShape a sh:NodeShape;
    sh:targetClass fhir:AllergyIntolerance;
    sh:closed true.
_:n3-40 sh:path rdf:type.
_:n3-41 rdf:first fhir:AllergyIntolerance;
    rdf:rest rdf:nil.
_:n3-40 sh:in _:n3-41.
mshape:AllergyIntoleranceShape sh:property _:n3-40.
_:n3-42 sh:path fhir:category;
    sh:maxCount 1.
mshape:AllergyIntoleranceShape sh:property _:n3-42.
_:n3-44 rdf:first fhir:category;
    rdf:rest _:n3-45.
_:n3-45 rdf:first _:n3-46.
_:n3-46 sh:zeroOrMorePath rdf:rest.
_:n3-45 rdf:rest _:n3-47.
_:n3-47 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-43 sh:path _:n3-44;
    sh:node mshape:AllergyCategoryShape.
mshape:AllergyIntoleranceShape sh:property _:n3-43.
_:n3-48 sh:path fhir:clinicalStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirCodeableConceptShape.
mshape:AllergyIntoleranceShape sh:property _:n3-48.
_:n3-49 sh:path fhir:code;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirRxNormConceptShape.
mshape:AllergyIntoleranceShape sh:property _:n3-49.
_:n3-50 sh:path fhir:criticality;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:AllergyIntoleranceShape sh:property _:n3-50.
_:n3-52 rdf:first fhir:criticality;
    rdf:rest _:n3-53.
_:n3-53 rdf:first fhir:v;
    rdf:rest rdf:nil.
_:n3-51 sh:path _:n3-52.
_:n3-54 rdf:first "high";
    rdf:rest _:n3-55.
_:n3-55 rdf:first "low";
    rdf:rest _:n3-56.
_:n3-56 rdf:first "unable-to-assess";
    rdf:rest rdf:nil.
_:n3-51 sh:in _:n3-54;
    sh:message "Use low, high or unable-to-assess for criticality."@en.
mshape:AllergyIntoleranceShape sh:property _:n3-51.
_:n3-57 sh:path fhir:id;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirIdShape.
mshape:AllergyIntoleranceShape sh:property _:n3-57.
_:n3-58 sh:path fhir:nodeRole;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-59 rdf:first fhir:treeRoot;
    rdf:rest rdf:nil.
_:n3-58 sh:in _:n3-59.
mshape:AllergyIntoleranceShape sh:property _:n3-58.
_:n3-60 sh:path fhir:note;
    sh:maxCount 1.
mshape:AllergyIntoleranceShape sh:property _:n3-60.
_:n3-62 rdf:first fhir:note;
    rdf:rest _:n3-63.
_:n3-63 rdf:first _:n3-64.
_:n3-64 sh:zeroOrMorePath rdf:rest.
_:n3-63 rdf:rest _:n3-65.
_:n3-65 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-61 sh:path _:n3-62;
    sh:node mshape:FhirAnnotationShape.
mshape:AllergyIntoleranceShape sh:property _:n3-61.
_:n3-66 sh:path fhir:patient;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:AllergyIntoleranceShape sh:property _:n3-66.
_:n3-67 sh:path fhir:recordedDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirDateTimeShape.
mshape:AllergyIntoleranceShape sh:property _:n3-67.
_:n3-68 sh:path fhir:verificationStatus;
    sh:maxCount 1;
    sh:node mshape:FhirCodeableConceptShape.
mshape:AllergyIntoleranceShape sh:property _:n3-68.
mshape:AllergyCategoryShape a sh:NodeShape.
_:n3-69 sh:path fhir:v;
    sh:datatype xsd:string.
_:n3-70 rdf:first "food";
    rdf:rest _:n3-71.
_:n3-71 rdf:first "medication";
    rdf:rest _:n3-72.
_:n3-72 rdf:first "environment";
    rdf:rest _:n3-73.
_:n3-73 rdf:first "biologic";
    rdf:rest rdf:nil.
_:n3-69 sh:in _:n3-70.
mshape:AllergyCategoryShape sh:property _:n3-69.
`,
  "appraisal-credential": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.
@prefix cred: <https://www.w3.org/2018/credentials#>.
@prefix sec: <https://w3id.org/security#>.
@prefix fibo-fnd-arr-asmt: <https://spec.edmcouncil.org/fibo/ontology/FND/Arrangements/Assessments/>.
@prefix fibo-fnd-rel-rel: <https://spec.edmcouncil.org/fibo/ontology/FND/Relations/Relations/>.

mshape:AppraisalCredentialShape a sh:NodeShape;
    sh:targetClass mort:AppraisalCredential;
    sh:closed true.
_:n3-74 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:AppraisalCredentialShape sh:ignoredProperties _:n3-74.
_:n3-75 sh:select "\\n      SELECT $this ?value WHERE {\\n        $this <https://www.w3.org/2018/credentials#evidence> ?report .\\n        ?report <https://spec.edmcouncil.org/fibo/ontology/FND/Relations/Relations/evaluates> ?value .\\n        $this <https://www.w3.org/2018/credentials#credentialSubject> ?subject .\\n        ?subject <https://solid-mortgage-vocab.vercel.app/mort#subjectProperty> ?property .\\n        FILTER (?value != ?property)\\n      }\\n    ";
    sh:message "the appraisal evidence must evaluate the credentialSubject's mort:subjectProperty".
mshape:AppraisalCredentialShape sh:sparql _:n3-75.
_:n3-76 sh:path rdf:type;
    sh:hasValue mort:AppraisalCredential.
mshape:AppraisalCredentialShape sh:property _:n3-76.
_:n3-77 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:AppraisalCredentialShape sh:property _:n3-77.
_:n3-78 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:AppraisalCredentialShape sh:property _:n3-78.
_:n3-79 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:AppraisalCredentialShape sh:property _:n3-79.
_:n3-80 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:AppraisalSubjectShape.
mshape:AppraisalCredentialShape sh:property _:n3-80.
_:n3-81 sh:path cred:evidence;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:AppraisalEvidenceShape.
mshape:AppraisalCredentialShape sh:property _:n3-81.
_:n3-82 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:AppraisalCredentialShape sh:property _:n3-82.
_:n3-83 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:AppraisalCredentialShape sh:property _:n3-83.
_:n3-84 sh:path cred:validFrom;
    sh:lessThan cred:validUntil;
    sh:message "valid until must be after valid from"@en.
mshape:AppraisalCredentialShape sh:property _:n3-84.
_:n3-85 sh:path cred:validUntil;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:AppraisalCredentialShape sh:property _:n3-85.
mshape:AppraisalSubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-86 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:AppraisalSubjectShape sh:ignoredProperties _:n3-86.
_:n3-87 sh:path mort:subjectProperty;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:AppraisedPropertyShape.
mshape:AppraisalSubjectShape sh:property _:n3-87.
mshape:AppraisalEvidenceShape a sh:NodeShape;
    sh:closed true.
_:n3-88 sh:path rdf:type;
    sh:hasValue fibo-fnd-arr-asmt:Appraisal.
mshape:AppraisalEvidenceShape sh:property _:n3-88.
_:n3-89 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:AppraisalEvidenceShape sh:property _:n3-89.
_:n3-90 sh:path fibo-fnd-rel-rel:evaluates;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI.
mshape:AppraisalEvidenceShape sh:property _:n3-90.
_:n3-91 sh:path fibo-fnd-rel-rel:isGeneratedBy;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:AppraiserShape.
mshape:AppraisalEvidenceShape sh:property _:n3-91.
mshape:AppraiserShape a sh:NodeShape;
    sh:closed true.
_:n3-92 sh:path rdf:type;
    sh:hasValue fibo-fnd-arr-asmt:Appraiser.
mshape:AppraiserShape sh:property _:n3-92.
_:n3-93 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:AppraiserShape sh:property _:n3-93.
_:n3-94 sh:path mort:appraiserLicenseId;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 4.
mshape:AppraiserShape sh:property _:n3-94.
`,
  "asset-credential": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix cred: <https://www.w3.org/2018/credentials#>.
@prefix sec: <https://w3id.org/security#>.

mshape:AssetCredentialShape a sh:NodeShape;
    sh:targetClass mort:AssetCredential;
    sh:closed true.
_:n3-95 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:AssetCredentialShape sh:ignoredProperties _:n3-95.
_:n3-96 sh:path rdf:type;
    sh:hasValue mort:AssetCredential.
mshape:AssetCredentialShape sh:property _:n3-96.
_:n3-97 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:AssetCredentialShape sh:property _:n3-97.
_:n3-98 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:AssetCredentialShape sh:property _:n3-98.
_:n3-99 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:AssetCredentialShape sh:property _:n3-99.
_:n3-100 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:AssetSubjectShape.
mshape:AssetCredentialShape sh:property _:n3-100.
_:n3-101 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:AssetCredentialShape sh:property _:n3-101.
_:n3-102 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:AssetCredentialShape sh:property _:n3-102.
_:n3-103 sh:path cred:validFrom;
    sh:lessThan cred:validUntil;
    sh:message "valid until must be after valid from"@en.
mshape:AssetCredentialShape sh:property _:n3-103.
_:n3-104 sh:path cred:validUntil;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:AssetCredentialShape sh:property _:n3-104.
mshape:AssetSubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-105 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:AssetSubjectShape sh:ignoredProperties _:n3-105.
_:n3-106 sh:path schema:owns;
    sh:minCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:DepositAccountShape.
mshape:AssetSubjectShape sh:property _:n3-106.
mshape:DepositAccountShape a sh:NodeShape;
    sh:closed true.
_:n3-107 sh:path rdf:type;
    sh:hasValue schema:DepositAccount.
mshape:DepositAccountShape sh:property _:n3-107.
_:n3-108 sh:path schema:amount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:DepositAccountShape sh:property _:n3-108.
_:n3-109 sh:path schema:provider;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:OrganizationShape.
mshape:DepositAccountShape sh:property _:n3-109.
_:n3-110 sh:path mort:accountLast4;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^([0-9]{4})$";
    sh:message "accountLast4 must be exactly four digits"@en.
mshape:DepositAccountShape sh:property _:n3-110.
`,
  "borrower-profile": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix fibo-fbc-dae-dbt: <https://spec.edmcouncil.org/fibo/ontology/FBC/DebtAndEquities/Debt/>.

mshape:BorrowerProfileShape a sh:NodeShape;
    sh:targetClass fibo-fbc-dae-dbt:Borrower;
    sh:closed true.
_:n3-111 sh:path rdf:type;
    sh:hasValue schema:Person.
mshape:BorrowerProfileShape sh:property _:n3-111.
_:n3-112 sh:path rdf:type;
    sh:hasValue fibo-fbc-dae-dbt:Borrower.
mshape:BorrowerProfileShape sh:property _:n3-112.
_:n3-113 sh:path schema:address;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PostalAddressShape.
mshape:BorrowerProfileShape sh:property _:n3-113.
_:n3-114 sh:path schema:birthDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:BorrowerProfileShape sh:property _:n3-114.
_:n3-115 sh:path schema:email;
    sh:minCount 1;
    sh:datatype xsd:string;
    sh:pattern "^([^@\\\\s]+@[^@\\\\s]+\\\\.[^@\\\\s]+)$".
mshape:BorrowerProfileShape sh:property _:n3-115.
_:n3-116 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:BorrowerProfileShape sh:property _:n3-116.
_:n3-117 sh:path schema:telephone;
    sh:maxCount 1;
    sh:datatype xsd:string.
mshape:BorrowerProfileShape sh:property _:n3-117.
_:n3-118 sh:path mort:maritalStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-119 rdf:first mort:MaritalStatus-Married;
    rdf:rest _:n3-120.
_:n3-120 rdf:first mort:MaritalStatus-Separated;
    rdf:rest _:n3-121.
_:n3-121 rdf:first mort:MaritalStatus-Unmarried;
    rdf:rest rdf:nil.
_:n3-118 sh:in _:n3-119;
    sh:message "maritalStatus must be a concept from mort:MaritalStatusScheme (URLA section 1a)"@en.
mshape:BorrowerProfileShape sh:property _:n3-118.
`,
  "cash-flow-credential": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix cred: <https://www.w3.org/2018/credentials#>.
@prefix sec: <https://w3id.org/security#>.

mshape:CashFlowCredentialShape a sh:NodeShape;
    sh:targetClass mort:CashFlowCredential;
    sh:closed true.
_:n3-122 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:CashFlowCredentialShape sh:ignoredProperties _:n3-122.
_:n3-123 sh:path rdf:type;
    sh:hasValue mort:CashFlowCredential.
mshape:CashFlowCredentialShape sh:property _:n3-123.
_:n3-124 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:CashFlowCredentialShape sh:property _:n3-124.
_:n3-125 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:CashFlowCredentialShape sh:property _:n3-125.
_:n3-126 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:CashFlowCredentialShape sh:property _:n3-126.
_:n3-127 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:CashFlowSubjectShape;
    sh:message "credentialSubject must be the borrower WebID (holder binding)"@en.
mshape:CashFlowCredentialShape sh:property _:n3-127.
_:n3-128 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:CashFlowCredentialShape sh:property _:n3-128.
_:n3-129 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:CashFlowCredentialShape sh:property _:n3-129.
_:n3-130 sh:path cred:validFrom;
    sh:lessThan cred:validUntil;
    sh:message "valid until must be after valid from"@en.
mshape:CashFlowCredentialShape sh:property _:n3-130.
_:n3-131 sh:path cred:validUntil;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:CashFlowCredentialShape sh:property _:n3-131.
mshape:CashFlowSubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-132 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:CashFlowSubjectShape sh:ignoredProperties _:n3-132.
_:n3-133 sh:path schema:owns;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:DepositAccountShape.
mshape:CashFlowSubjectShape sh:property _:n3-133.
_:n3-134 sh:path mort:averageDailyBalance;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:CashFlowSubjectShape sh:property _:n3-134.
_:n3-135 sh:path mort:cashFlowScoreValue;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 300;
    sh:maxInclusive 850;
    sh:message "cashFlowScoreValue must fit its 3-digit ZK budget (300..850)"@en.
mshape:CashFlowSubjectShape sh:property _:n3-135.
_:n3-136 sh:path mort:depositStream;
    sh:minCount 1;
    sh:maxCount 8;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:DepositStreamShape.
mshape:CashFlowSubjectShape sh:property _:n3-136.
_:n3-137 sh:path mort:nsf90Count;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 0;
    sh:maxInclusive 99;
    sh:message "nsf90Count must fit its ZK budget (0..99 returned payments)"@en.
mshape:CashFlowSubjectShape sh:property _:n3-137.
_:n3-138 sh:path mort:observationMonths;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 1;
    sh:maxInclusive 36.
mshape:CashFlowSubjectShape sh:property _:n3-138.
_:n3-139 sh:path mort:scoreModel;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-140 rdf:first mort:ScoreModel-CashFlowV1;
    rdf:rest rdf:nil.
_:n3-139 sh:in _:n3-140.
mshape:CashFlowSubjectShape sh:property _:n3-139.
mshape:DepositStreamShape a sh:NodeShape;
    sh:closed true.
_:n3-141 sh:path rdf:type;
    sh:hasValue mort:DepositStream.
mshape:DepositStreamShape sh:property _:n3-141.
_:n3-142 sh:path schema:amount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:DepositStreamShape sh:property _:n3-142.
_:n3-143 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:DepositStreamShape sh:property _:n3-143.
`,
  "claim-case": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.
@prefix odrl: <http://www.w3.org/ns/odrl/2/>.

mshape:ClaimCaseShape a sh:NodeShape;
    sh:targetClass mort:ClaimCase;
    sh:closed true.
_:n3-144 sh:path rdf:type;
    sh:hasValue mort:ClaimCase.
mshape:ClaimCaseShape sh:property _:n3-144.
_:n3-145 sh:path dcterms:modified;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:ClaimCaseShape sh:property _:n3-145.
_:n3-146 sh:path dcterms:type;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-147 rdf:first mort:CaseKind-InsuranceClaim;
    rdf:rest _:n3-148.
_:n3-148 rdf:first mort:CaseKind-RepairJob;
    rdf:rest rdf:nil.
_:n3-146 sh:in _:n3-147.
mshape:ClaimCaseShape sh:property _:n3-146.
_:n3-149 sh:path odrl:hasPolicy;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:ClaimCaseShape sh:property _:n3-149.
_:n3-150 sh:path schema:about;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:ClaimCaseShape sh:property _:n3-150.
_:n3-151 sh:path schema:acceptedOffer;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:ClaimCaseShape sh:property _:n3-151.
_:n3-152 sh:path schema:actionStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-153 rdf:first schema:ActiveActionStatus;
    rdf:rest _:n3-154.
_:n3-154 rdf:first schema:CompletedActionStatus;
    rdf:rest rdf:nil.
_:n3-152 sh:in _:n3-153.
mshape:ClaimCaseShape sh:property _:n3-152.
_:n3-155 sh:path schema:customer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:ClaimCaseShape sh:property _:n3-155.
_:n3-156 sh:path schema:description;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:ClaimCaseShape sh:property _:n3-156.
_:n3-157 sh:path schema:identifier;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:ClaimCaseShape sh:property _:n3-157.
`,
  "closed-end-disclosure": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.
@prefix fibo-fbc-dae-dbt: <https://spec.edmcouncil.org/fibo/ontology/FBC/DebtAndEquities/Debt/>.

mshape:ClosedEndCreditDisclosureShape a sh:NodeShape;
    sh:targetClass mort:ClosedEndCreditDisclosure;
    sh:closed true.
_:n3-158 sh:path rdf:type;
    sh:hasValue mort:ClosedEndCreditDisclosure.
mshape:ClosedEndCreditDisclosureShape sh:property _:n3-158.
_:n3-159 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:ClosedEndCreditDisclosureShape sh:property _:n3-159.
_:n3-160 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:ClosedEndCreditDisclosureShape sh:property _:n3-160.
_:n3-161 sh:path schema:description;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:ClosedEndCreditDisclosureShape sh:property _:n3-161.
_:n3-162 sh:path schema:loanPaymentAmount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:ClosedEndCreditDisclosureShape sh:property _:n3-162.
_:n3-163 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:ClosedEndCreditDisclosureShape sh:property _:n3-163.
_:n3-164 sh:path schema:numberOfLoanPayments;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 1;
    sh:maxInclusive 60.
mshape:ClosedEndCreditDisclosureShape sh:property _:n3-164.
_:n3-165 sh:path mort:amountFinanced;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:ClosedEndCreditDisclosureShape sh:property _:n3-165.
_:n3-166 sh:path mort:annualPercentageRate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal;
    sh:minInclusive 0.0;
    sh:maxInclusive 36.0;
    sh:message "the demo's small-dollar loans stay at or under a 36% APR"@en.
mshape:ClosedEndCreditDisclosureShape sh:property _:n3-166.
_:n3-167 sh:path mort:financeCharge;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:ClosedEndCreditDisclosureShape sh:property _:n3-167.
_:n3-168 sh:path mort:loanNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:ClosedEndCreditDisclosureShape sh:property _:n3-168.
_:n3-169 sh:path mort:paymentIntervalDays;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 1;
    sh:maxInclusive 31.
mshape:ClosedEndCreditDisclosureShape sh:property _:n3-169.
_:n3-170 sh:path mort:totalOfPayments;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:ClosedEndCreditDisclosureShape sh:property _:n3-170.
_:n3-171 sh:path fibo-fbc-dae-dbt:hasBorrower;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:ClosedEndCreditDisclosureShape sh:property _:n3-171.
`,
  "closing-disclosure": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.
@prefix fibo-fbc-dae-dbt: <https://spec.edmcouncil.org/fibo/ontology/FBC/DebtAndEquities/Debt/>.
@prefix fibo-loan-ln-ln: <https://spec.edmcouncil.org/fibo/ontology/LOAN/LoansGeneral/Loans/>.

mshape:ClosingDisclosureShape a sh:NodeShape;
    sh:targetClass mort:ClosingDisclosure;
    sh:closed true.
_:n3-172 sh:path rdf:type;
    sh:hasValue mort:ClosingDisclosure.
mshape:ClosingDisclosureShape sh:property _:n3-172.
_:n3-173 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:ClosingDisclosureShape sh:property _:n3-173.
_:n3-174 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:ClosingDisclosureShape sh:property _:n3-174.
_:n3-175 sh:path schema:interestRate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal;
    sh:minInclusive 0.0;
    sh:maxInclusive 25.0;
    sh:message "interestRate is the note rate in percent (e.g. 6.5)"@en.
mshape:ClosingDisclosureShape sh:property _:n3-175.
_:n3-176 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:ClosingDisclosureShape sh:property _:n3-176.
_:n3-177 sh:path mort:annualPercentageRate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal;
    sh:minInclusive 0.0;
    sh:maxInclusive 40.0.
mshape:ClosingDisclosureShape sh:property _:n3-177.
_:n3-178 sh:path mort:cashToClose;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:ClosingDisclosureShape sh:property _:n3-178.
_:n3-179 sh:path mort:closingDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:ClosingDisclosureShape sh:property _:n3-179.
_:n3-180 sh:path mort:disbursementDate;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:ClosingDisclosureShape sh:property _:n3-180.
_:n3-181 sh:path mort:estimatedTotalMonthlyPayment;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:ClosingDisclosureShape sh:property _:n3-181.
_:n3-182 sh:path mort:loanNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:ClosingDisclosureShape sh:property _:n3-182.
_:n3-183 sh:path mort:loanTermMonths;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 12;
    sh:maxInclusive 480.
mshape:ClosingDisclosureShape sh:property _:n3-183.
_:n3-184 sh:path mort:monthlyPrincipalAndInterest;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:ClosingDisclosureShape sh:property _:n3-184.
_:n3-185 sh:path mort:receivedDate;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:ClosingDisclosureShape sh:property _:n3-185.
_:n3-186 sh:path mort:subjectProperty;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PropertyShape.
mshape:ClosingDisclosureShape sh:property _:n3-186.
_:n3-187 sh:path fibo-fbc-dae-dbt:hasBorrower;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:ClosingDisclosureShape sh:property _:n3-187.
_:n3-188 sh:path fibo-loan-ln-ln:hasPrincipalAmount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:ClosingDisclosureShape sh:property _:n3-188.
_:n3-189 sh:path fibo-loan-ln-ln:hasTotalClosingCosts;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:ClosingDisclosureShape sh:property _:n3-189.
`,
  "closing-record": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix fibo-fbc-dae-dbt: <https://spec.edmcouncil.org/fibo/ontology/FBC/DebtAndEquities/Debt/>.
@prefix fibo-loan-ln-ln: <https://spec.edmcouncil.org/fibo/ontology/LOAN/LoansGeneral/Loans/>.
@prefix fibo-loan-reln-mtg: <https://spec.edmcouncil.org/fibo/ontology/LOAN/RealEstateLoans/Mortgages/>.

mshape:ClosingRecordShape a sh:NodeShape;
    sh:targetClass fibo-loan-reln-mtg:Mortgage;
    sh:closed true.
_:n3-190 sh:path rdf:type;
    sh:hasValue fibo-loan-reln-mtg:Mortgage.
mshape:ClosingRecordShape sh:property _:n3-190.
_:n3-191 sh:path schema:interestRate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal;
    sh:minInclusive 0.0;
    sh:maxInclusive 25.0;
    sh:message "interestRate is the note rate in percent (e.g. 6.125)"@en.
mshape:ClosingRecordShape sh:property _:n3-191.
_:n3-192 sh:path mort:closingDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:ClosingRecordShape sh:property _:n3-192.
_:n3-193 sh:path mort:eNoteReference;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:ClosingRecordShape sh:property _:n3-193.
_:n3-194 sh:path mort:loanTermMonths;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 12;
    sh:maxInclusive 480.
mshape:ClosingRecordShape sh:property _:n3-194.
_:n3-195 sh:path mort:recordingReference;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:ClosingRecordShape sh:property _:n3-195.
_:n3-196 sh:path mort:subjectProperty;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PropertyShape.
mshape:ClosingRecordShape sh:property _:n3-196.
_:n3-197 sh:path fibo-fbc-dae-dbt:hasBorrower;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:ClosingRecordShape sh:property _:n3-197.
_:n3-198 sh:path fibo-loan-ln-ln:hasPrincipalAmount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:ClosingRecordShape sh:property _:n3-198.
_:n3-199 sh:path fibo-loan-ln-ln:hasTotalClosingCosts;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:ClosingRecordShape sh:property _:n3-199.
_:n3-200 sh:path fibo-loan-ln-ln:isServicedBy;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:OrganizationShape.
mshape:ClosingRecordShape sh:property _:n3-200.
`,
  common: `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix status: <https://www.w3.org/ns/credentials/status#>.
@prefix fibo-fnd-arr-asmt: <https://spec.edmcouncil.org/fibo/ontology/FND/Arrangements/Assessments/>.
@prefix fibo-fnd-plc-rp: <https://spec.edmcouncil.org/fibo/ontology/FND/Places/RealProperty/>.

mshape:PostalAddressShape a sh:NodeShape;
    sh:closed true.
_:n3-201 sh:path rdf:type;
    sh:hasValue schema:PostalAddress.
mshape:PostalAddressShape sh:property _:n3-201.
_:n3-202 sh:path schema:addressLocality;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:PostalAddressShape sh:property _:n3-202.
_:n3-203 sh:path schema:addressRegion;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^([A-Z]{2})$";
    sh:message "addressRegion must be a two-letter US state code"@en.
mshape:PostalAddressShape sh:property _:n3-203.
_:n3-204 sh:path schema:postalCode;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^([0-9]{5}(-[0-9]{4})?)$";
    sh:message "postalCode must be a US ZIP or ZIP+4"@en.
mshape:PostalAddressShape sh:property _:n3-204.
_:n3-205 sh:path schema:streetAddress;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:PostalAddressShape sh:property _:n3-205.
mshape:OrganizationShape a sh:NodeShape;
    sh:closed true.
_:n3-206 sh:path rdf:type;
    sh:hasValue schema:Organization.
mshape:OrganizationShape sh:property _:n3-206.
_:n3-207 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:OrganizationShape sh:property _:n3-207.
mshape:MonetaryAmountShape a sh:NodeShape;
    sh:closed true.
_:n3-208 sh:path rdf:type;
    sh:hasValue schema:MonetaryAmount.
mshape:MonetaryAmountShape sh:property _:n3-208.
_:n3-209 sh:path schema:currency;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string.
_:n3-210 rdf:first "USD";
    rdf:rest rdf:nil.
_:n3-209 sh:in _:n3-210.
mshape:MonetaryAmountShape sh:property _:n3-209.
_:n3-211 sh:path schema:value;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal;
    sh:minInclusive 0.0.
mshape:MonetaryAmountShape sh:property _:n3-211.
mshape:AppraisedValueShape a sh:NodeShape;
    sh:closed true.
_:n3-212 sh:path rdf:type;
    sh:hasValue schema:MonetaryAmount.
mshape:AppraisedValueShape sh:property _:n3-212.
_:n3-213 sh:path rdf:type;
    sh:hasValue fibo-fnd-arr-asmt:AppraisedValue.
mshape:AppraisedValueShape sh:property _:n3-213.
_:n3-214 sh:path schema:currency;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string.
_:n3-215 rdf:first "USD";
    rdf:rest rdf:nil.
_:n3-214 sh:in _:n3-215.
mshape:AppraisedValueShape sh:property _:n3-214.
_:n3-216 sh:path schema:value;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal;
    sh:minInclusive 0.0.
mshape:AppraisedValueShape sh:property _:n3-216.
mshape:PropertyShape a sh:NodeShape;
    sh:closed true.
_:n3-217 sh:path rdf:type;
    sh:hasValue fibo-fnd-plc-rp:RealEstate.
mshape:PropertyShape sh:property _:n3-217.
_:n3-218 sh:path schema:address;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PostalAddressShape.
mshape:PropertyShape sh:property _:n3-218.
_:n3-219 sh:path fibo-fnd-arr-asmt:hasEstimatedValue;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:AppraisedValueShape.
mshape:PropertyShape sh:property _:n3-219.
mshape:AppraisedPropertyShape a sh:NodeShape;
    sh:node mshape:PropertyShape.
_:n3-220 sh:path fibo-fnd-arr-asmt:hasEstimatedValue;
    sh:minCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:AppraisedValueShape;
    sh:message "an appraised property must carry its appraised value"@en.
mshape:AppraisedPropertyShape sh:property _:n3-220.
mshape:BitstringStatusListEntryShape a sh:NodeShape;
    sh:closed true.
_:n3-221 sh:path rdf:type;
    sh:hasValue status:BitstringStatusListEntry.
mshape:BitstringStatusListEntryShape sh:property _:n3-221.
_:n3-222 sh:path status:statusListCredential;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:pattern "^https?://";
    sh:message "statusListCredential must be the http(s) IRI of the status list credential"@en.
mshape:BitstringStatusListEntryShape sh:property _:n3-222.
_:n3-223 sh:path status:statusListIndex;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^((0|[1-9][0-9]*))$";
    sh:message "statusListIndex must be a non-negative integer string"@en.
mshape:BitstringStatusListEntryShape sh:property _:n3-223.
_:n3-224 sh:path status:statusPurpose;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string.
_:n3-225 rdf:first "revocation";
    rdf:rest _:n3-226.
_:n3-226 rdf:first "suspension";
    rdf:rest rdf:nil.
_:n3-224 sh:in _:n3-225;
    sh:message "statusPurpose must be revocation or suspension"@en.
mshape:BitstringStatusListEntryShape sh:property _:n3-224.
_:n3-227 sh:path rdf:type;
    sh:minCount 1;
    sh:maxCount 1;
    sh:hasValue status:BitstringStatusListEntry.
mshape:BitstringStatusListEntryShape sh:property _:n3-227.
`,
  "consent-receipt": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix dcterms: <http://purl.org/dc/terms/>.
@prefix odrl: <http://www.w3.org/ns/odrl/2/>.
@prefix dpv: <https://w3id.org/dpv#>.

mshape:ConsentReceiptShape a sh:NodeShape;
    sh:targetClass dpv:ConsentReceipt;
    sh:closed true.
_:n3-228 sh:path rdf:type;
    sh:hasValue dpv:ConsentReceipt.
mshape:ConsentReceiptShape sh:property _:n3-228.
_:n3-229 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:ConsentReceiptShape sh:property _:n3-229.
_:n3-230 sh:path odrl:target;
    sh:minCount 1;
    sh:nodeKind sh:IRI.
mshape:ConsentReceiptShape sh:property _:n3-230.
_:n3-231 sh:path dpv:hasConsentStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-232 rdf:first dpv:ConsentExpired;
    rdf:rest _:n3-233.
_:n3-233 rdf:first dpv:ConsentGiven;
    rdf:rest _:n3-234.
_:n3-234 rdf:first dpv:ConsentWithdrawn;
    rdf:rest rdf:nil.
_:n3-231 sh:in _:n3-232.
mshape:ConsentReceiptShape sh:property _:n3-231.
_:n3-235 sh:path dpv:hasDataController;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:ConsentReceiptShape sh:property _:n3-235.
_:n3-236 sh:path dpv:hasDataSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:ConsentReceiptShape sh:property _:n3-236.
_:n3-237 sh:path dpv:hasPolicy;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:ConsentReceiptShape sh:property _:n3-237.
_:n3-238 sh:path dpv:hasPurpose;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:ConsentReceiptShape sh:property _:n3-238.
`,
  "contact-details": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.

mshape:ContactDetailsShape a sh:NodeShape;
    sh:targetClass schema:ContactPoint;
    sh:closed true.
_:n3-239 sh:path rdf:type;
    sh:hasValue schema:ContactPoint.
mshape:ContactDetailsShape sh:property _:n3-239.
_:n3-240 sh:path schema:address;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PostalAddressShape.
mshape:ContactDetailsShape sh:property _:n3-240.
_:n3-241 sh:path schema:email;
    sh:minCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:ContactDetailsShape sh:property _:n3-241.
_:n3-242 sh:path schema:telephone;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:ContactDetailsShape sh:property _:n3-242.
`,
  "credential-pointer": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.

mshape:CredentialPointerShape a sh:NodeShape;
    sh:targetClass mort:CredentialPointer;
    sh:closed true.
_:n3-243 sh:path rdf:type;
    sh:hasValue mort:CredentialPointer.
mshape:CredentialPointerShape sh:property _:n3-243.
_:n3-244 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:CredentialPointerShape sh:property _:n3-244.
_:n3-245 sh:path dcterms:type;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:CredentialPointerShape sh:property _:n3-245.
_:n3-246 sh:path schema:sha256;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^([0-9a-f]{64})$".
mshape:CredentialPointerShape sh:property _:n3-246.
_:n3-247 sh:path schema:url;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:CredentialPointerShape sh:property _:n3-247.
_:n3-248 sh:path mort:asOf;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:CredentialPointerShape sh:property _:n3-248.
_:n3-249 sh:path mort:checkedAt;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:CredentialPointerShape sh:property _:n3-249.
_:n3-250 sh:path mort:loanNumber;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:CredentialPointerShape sh:property _:n3-250.
_:n3-251 sh:path mort:signatureVerified;
    sh:maxCount 1;
    sh:datatype xsd:boolean.
mshape:CredentialPointerShape sh:property _:n3-251.
_:n3-252 sh:path mort:statusChecked;
    sh:maxCount 1;
    sh:datatype xsd:boolean.
mshape:CredentialPointerShape sh:property _:n3-252.
`,
  "credit-report": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.
@prefix fibo-fbc-dae-dbt: <https://spec.edmcouncil.org/fibo/ontology/FBC/DebtAndEquities/Debt/>.

mshape:CreditReportShape a sh:NodeShape;
    sh:targetClass mort:CreditReport;
    sh:closed true.
_:n3-253 sh:path rdf:type;
    sh:hasValue mort:CreditReport.
mshape:CreditReportShape sh:property _:n3-253.
_:n3-254 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:CreditReportShape sh:property _:n3-254.
_:n3-255 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:CreditReportShape sh:property _:n3-255.
_:n3-256 sh:path schema:identifier;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:CreditReportShape sh:property _:n3-256.
_:n3-257 sh:path mort:authorisedBy;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:CreditReportShape sh:property _:n3-257.
_:n3-258 sh:path mort:loanNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:CreditReportShape sh:property _:n3-258.
_:n3-259 sh:path mort:permissiblePurpose;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:CreditReportShape sh:property _:n3-259.
_:n3-260 sh:path mort:scoreDisclosure;
    sh:minCount 1;
    sh:maxCount 3;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:ScoreDisclosureShape.
mshape:CreditReportShape sh:property _:n3-260.
_:n3-261 sh:path mort:totalMonthlyDebtUsd;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 0;
    sh:maxInclusive 9999.
mshape:CreditReportShape sh:property _:n3-261.
_:n3-262 sh:path fibo-fbc-dae-dbt:hasBorrower;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:CreditReportShape sh:property _:n3-262.
`,
  "credit-score-credential": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix cred: <https://www.w3.org/2018/credentials#>.
@prefix sec: <https://w3id.org/security#>.

mshape:CreditScoreCredentialShape a sh:NodeShape;
    sh:targetClass mort:CreditScoreCredential;
    sh:closed true.
_:n3-263 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:CreditScoreCredentialShape sh:ignoredProperties _:n3-263.
_:n3-264 sh:path rdf:type;
    sh:hasValue mort:CreditScoreCredential.
mshape:CreditScoreCredentialShape sh:property _:n3-264.
_:n3-265 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:CreditScoreCredentialShape sh:property _:n3-265.
_:n3-266 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:CreditScoreCredentialShape sh:property _:n3-266.
_:n3-267 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:CreditScoreCredentialShape sh:property _:n3-267.
_:n3-268 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:CreditScoreSubjectShape.
mshape:CreditScoreCredentialShape sh:property _:n3-268.
_:n3-269 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:CreditScoreCredentialShape sh:property _:n3-269.
_:n3-270 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:CreditScoreCredentialShape sh:property _:n3-270.
_:n3-271 sh:path cred:validFrom;
    sh:lessThan cred:validUntil;
    sh:message "valid until must be after valid from"@en.
mshape:CreditScoreCredentialShape sh:property _:n3-271.
_:n3-272 sh:path cred:validUntil;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:CreditScoreCredentialShape sh:property _:n3-272.
mshape:CreditScoreSubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-273 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:CreditScoreSubjectShape sh:ignoredProperties _:n3-273.
_:n3-274 sh:path mort:creditScoreValue;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 300;
    sh:maxInclusive 850;
    sh:message "creditScoreValue must fit decision 0005's 3-digit budget (300..850)"@en.
mshape:CreditScoreSubjectShape sh:property _:n3-274.
_:n3-275 sh:path mort:scoreModel;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-276 rdf:first mort:ScoreModel-FICO8;
    rdf:rest rdf:nil.
_:n3-275 sh:in _:n3-276;
    sh:message "scoreModel must be a concept from mort:ScoreModelScheme"@en.
mshape:CreditScoreSubjectShape sh:property _:n3-275.
_:n3-277 sh:path mort:totalMonthlyDebtUsd;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 0;
    sh:maxInclusive 9999;
    sh:message "totalMonthlyDebtUsd must fit decision 0005's 4-digit budget (0..9999 whole USD/month)"@en.
mshape:CreditScoreSubjectShape sh:property _:n3-277.
`,
  "damage-report": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.

mshape:DamageReportShape a sh:NodeShape;
    sh:targetClass mort:DamageReport;
    sh:closed true.
_:n3-278 sh:path rdf:type;
    sh:hasValue mort:DamageReport.
mshape:DamageReportShape sh:property _:n3-278.
_:n3-279 sh:path dcterms:created;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:DamageReportShape sh:property _:n3-279.
_:n3-280 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:DamageReportShape sh:property _:n3-280.
_:n3-281 sh:path schema:about;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:DamageReportShape sh:property _:n3-281.
_:n3-282 sh:path schema:description;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:DamageReportShape sh:property _:n3-282.
_:n3-283 sh:path schema:image;
    sh:minCount 1;
    sh:nodeKind sh:IRI.
mshape:DamageReportShape sh:property _:n3-283.
_:n3-284 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:DamageReportShape sh:property _:n3-284.
_:n3-285 sh:path mort:damageItem;
    sh:minCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:DamageReportShape sh:property _:n3-285.
_:n3-286 sh:path mort:vehicle;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:VehicleShape.
mshape:DamageReportShape sh:property _:n3-286.
`,
  "data-product": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix dcterms: <http://purl.org/dc/terms/>.
@prefix odrl: <http://www.w3.org/ns/odrl/2/>.
@prefix dpv: <https://w3id.org/dpv#>.
@prefix dcat: <http://www.w3.org/ns/dcat#>.
@prefix dprod: <https://ekgf.github.io/dprod/>.

mshape:DataProductShape a sh:NodeShape;
    sh:targetClass dprod:DataProduct;
    sh:closed true.
_:n3-287 sh:path rdf:type;
    sh:hasValue dprod:DataProduct.
mshape:DataProductShape sh:property _:n3-287.
_:n3-288 sh:path dcterms:description;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:DataProductShape sh:property _:n3-288.
_:n3-289 sh:path dcterms:modified;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:DataProductShape sh:property _:n3-289.
_:n3-290 sh:path dcterms:title;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:DataProductShape sh:property _:n3-290.
_:n3-291 sh:path odrl:hasPolicy;
    sh:nodeKind sh:IRI.
mshape:DataProductShape sh:property _:n3-291.
_:n3-292 sh:path dprod:dataProductOwner;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:DataProductShape sh:property _:n3-292.
_:n3-293 sh:path dprod:outputPort;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:DataServiceShape.
mshape:DataProductShape sh:property _:n3-293.
_:n3-294 sh:path dprod:purpose;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:DataProductShape sh:property _:n3-294.
_:n3-295 sh:path dpv:hasPurpose;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:DataProductShape sh:property _:n3-295.
mshape:DataServiceShape a sh:NodeShape;
    sh:closed true.
_:n3-296 sh:path rdf:type;
    sh:hasValue dcat:DataService.
mshape:DataServiceShape sh:property _:n3-296.
_:n3-297 sh:path dcat:endpointURL;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:DataServiceShape sh:property _:n3-297.
`,
  "discharge-summary": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix fhir: <http://hl7.org/fhir/>.

mshape:DischargeSummaryShape a sh:NodeShape;
    sh:targetClass fhir:Composition;
    sh:closed true.
_:n3-298 sh:path rdf:type.
_:n3-299 rdf:first fhir:Composition;
    rdf:rest rdf:nil.
_:n3-298 sh:in _:n3-299.
mshape:DischargeSummaryShape sh:property _:n3-298.
_:n3-300 sh:path fhir:author;
    sh:minCount 1;
    sh:maxCount 1.
mshape:DischargeSummaryShape sh:property _:n3-300.
_:n3-302 rdf:first fhir:author;
    rdf:rest _:n3-303.
_:n3-303 rdf:first _:n3-304.
_:n3-304 sh:zeroOrMorePath rdf:rest.
_:n3-303 rdf:rest _:n3-305.
_:n3-305 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-301 sh:path _:n3-302;
    sh:minCount 1;
    sh:node mshape:FhirReferenceShape.
mshape:DischargeSummaryShape sh:property _:n3-301.
_:n3-306 sh:path fhir:date;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirDateTimeShape.
mshape:DischargeSummaryShape sh:property _:n3-306.
_:n3-307 sh:path fhir:id;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirIdShape.
mshape:DischargeSummaryShape sh:property _:n3-307.
_:n3-308 sh:path fhir:nodeRole;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-309 rdf:first fhir:treeRoot;
    rdf:rest rdf:nil.
_:n3-308 sh:in _:n3-309.
mshape:DischargeSummaryShape sh:property _:n3-308.
_:n3-310 sh:path fhir:note;
    sh:maxCount 1.
mshape:DischargeSummaryShape sh:property _:n3-310.
_:n3-312 rdf:first fhir:note;
    rdf:rest _:n3-313.
_:n3-313 rdf:first _:n3-314.
_:n3-314 sh:zeroOrMorePath rdf:rest.
_:n3-313 rdf:rest _:n3-315.
_:n3-315 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-311 sh:path _:n3-312;
    sh:node mshape:FhirAnnotationShape.
mshape:DischargeSummaryShape sh:property _:n3-311.
_:n3-316 sh:path fhir:section;
    sh:minCount 1;
    sh:maxCount 1.
mshape:DischargeSummaryShape sh:property _:n3-316.
_:n3-318 rdf:first fhir:section;
    rdf:rest _:n3-319.
_:n3-319 rdf:first _:n3-320.
_:n3-320 sh:zeroOrMorePath rdf:rest.
_:n3-319 rdf:rest _:n3-321.
_:n3-321 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-317 sh:path _:n3-318;
    sh:minCount 1;
    sh:node mshape:CompositionSectionShape.
mshape:DischargeSummaryShape sh:property _:n3-317.
_:n3-322 sh:path fhir:status;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:DischargeSummaryShape sh:property _:n3-322.
_:n3-324 rdf:first fhir:status;
    rdf:rest _:n3-325.
_:n3-325 rdf:first fhir:v;
    rdf:rest rdf:nil.
_:n3-323 sh:path _:n3-324.
_:n3-326 rdf:first "amended";
    rdf:rest _:n3-327.
_:n3-327 rdf:first "final";
    rdf:rest _:n3-328.
_:n3-328 rdf:first "preliminary";
    rdf:rest rdf:nil.
_:n3-323 sh:in _:n3-326;
    sh:message "For the discharge summary, use preliminary, final or amended."@en.
mshape:DischargeSummaryShape sh:property _:n3-323.
_:n3-329 sh:path fhir:subject;
    sh:minCount 1;
    sh:maxCount 1.
mshape:DischargeSummaryShape sh:property _:n3-329.
_:n3-331 rdf:first fhir:subject;
    rdf:rest _:n3-332.
_:n3-332 rdf:first _:n3-333.
_:n3-333 sh:zeroOrMorePath rdf:rest.
_:n3-332 rdf:rest _:n3-334.
_:n3-334 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-330 sh:path _:n3-331;
    sh:minCount 1;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:DischargeSummaryShape sh:property _:n3-330.
_:n3-335 sh:path fhir:title;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:DischargeSummaryShape sh:property _:n3-335.
_:n3-336 sh:path fhir:type;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:DischargeSummaryTypeShape.
mshape:DischargeSummaryShape sh:property _:n3-336.
mshape:CompositionSectionShape a sh:NodeShape;
    sh:closed true.
_:n3-337 sh:path fhir:entry;
    sh:maxCount 1.
mshape:CompositionSectionShape sh:property _:n3-337.
_:n3-339 rdf:first fhir:entry;
    rdf:rest _:n3-340.
_:n3-340 rdf:first _:n3-341.
_:n3-341 sh:zeroOrMorePath rdf:rest.
_:n3-340 rdf:rest _:n3-342.
_:n3-342 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-338 sh:path _:n3-339;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:CompositionSectionShape sh:property _:n3-338.
_:n3-343 sh:path fhir:title;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:CompositionSectionShape sh:property _:n3-343.
mshape:DischargeSummaryTypeShape a sh:NodeShape;
    sh:node mshape:FhirCodeableConceptShape.
_:n3-344 sh:path fhir:coding;
    sh:minCount 1;
    sh:maxCount 1.
mshape:DischargeSummaryTypeShape sh:property _:n3-344.
_:n3-346 rdf:first fhir:coding;
    rdf:rest _:n3-347.
_:n3-347 rdf:first _:n3-348.
_:n3-348 sh:zeroOrMorePath rdf:rest.
_:n3-347 rdf:rest _:n3-349.
_:n3-349 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-345 sh:path _:n3-346;
    sh:minCount 1;
    sh:node mshape:DischargeSummaryCodingShape.
mshape:DischargeSummaryTypeShape sh:property _:n3-345.
mshape:DischargeSummaryCodingShape a sh:NodeShape;
    sh:node mshape:FhirCodingShape.
_:n3-351 rdf:first fhir:code;
    rdf:rest _:n3-352.
_:n3-352 rdf:first fhir:v;
    rdf:rest rdf:nil.
_:n3-350 sh:path _:n3-351.
_:n3-353 rdf:first "18842-5";
    rdf:rest rdf:nil.
_:n3-350 sh:in _:n3-353;
    sh:message "Use the discharge summary code 18842-5."@en.
mshape:DischargeSummaryCodingShape sh:property _:n3-350.
`,
  document: `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.

mshape:DocumentShape a sh:NodeShape;
    sh:targetClass schema:DigitalDocument;
    sh:closed true.
_:n3-354 sh:path rdf:type;
    sh:hasValue schema:DigitalDocument.
mshape:DocumentShape sh:property _:n3-354.
_:n3-355 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:DocumentShape sh:property _:n3-355.
_:n3-356 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:DocumentShape sh:property _:n3-356.
_:n3-357 sh:path schema:about;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:DocumentShape sh:property _:n3-357.
_:n3-358 sh:path schema:description;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:DocumentShape sh:property _:n3-358.
_:n3-359 sh:path schema:identifier;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:DocumentShape sh:property _:n3-359.
_:n3-360 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:DocumentShape sh:property _:n3-360.
_:n3-361 sh:path schema:sha256;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^([0-9a-f]{64})$".
mshape:DocumentShape sh:property _:n3-361.
_:n3-362 sh:path mort:loanNumber;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:DocumentShape sh:property _:n3-362.
_:n3-363 sh:path mort:subjectProperty;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PropertyShape.
mshape:DocumentShape sh:property _:n3-363.
`,
  "employment-income-credential": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix cred: <https://www.w3.org/2018/credentials#>.
@prefix sec: <https://w3id.org/security#>.

mshape:EmploymentIncomeCredentialShape a sh:NodeShape;
    sh:targetClass mort:EmploymentIncomeCredential;
    sh:closed true.
_:n3-364 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:EmploymentIncomeCredentialShape sh:ignoredProperties _:n3-364.
_:n3-365 sh:path rdf:type;
    sh:hasValue mort:EmploymentIncomeCredential.
mshape:EmploymentIncomeCredentialShape sh:property _:n3-365.
_:n3-366 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:EmploymentIncomeCredentialShape sh:property _:n3-366.
_:n3-367 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:EmploymentIncomeCredentialShape sh:property _:n3-367.
_:n3-368 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:EmploymentIncomeCredentialShape sh:property _:n3-368.
_:n3-369 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:EmploymentIncomeSubjectShape;
    sh:message "credentialSubject must be the borrower WebID (holder binding, decision 0012)"@en.
mshape:EmploymentIncomeCredentialShape sh:property _:n3-369.
_:n3-370 sh:path cred:evidence;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI.
mshape:EmploymentIncomeCredentialShape sh:property _:n3-370.
_:n3-371 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:EmploymentIncomeCredentialShape sh:property _:n3-371.
_:n3-372 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:EmploymentIncomeCredentialShape sh:property _:n3-372.
_:n3-373 sh:path cred:validFrom;
    sh:lessThan cred:validUntil;
    sh:message "valid until must be after valid from"@en.
mshape:EmploymentIncomeCredentialShape sh:property _:n3-373.
_:n3-374 sh:path cred:validUntil;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:EmploymentIncomeCredentialShape sh:property _:n3-374.
mshape:EmploymentIncomeSubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-375 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:EmploymentIncomeSubjectShape sh:ignoredProperties _:n3-375.
_:n3-376 sh:path schema:jobTitle;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:EmploymentIncomeSubjectShape sh:property _:n3-376.
_:n3-377 sh:path schema:startDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:EmploymentIncomeSubjectShape sh:property _:n3-377.
_:n3-378 sh:path schema:worksFor;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:OrganizationShape.
mshape:EmploymentIncomeSubjectShape sh:property _:n3-378.
_:n3-379 sh:path mort:monthlyGrossIncomeUsd;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 0;
    sh:maxInclusive 9999;
    sh:message "monthlyGrossIncomeUsd must fit decision 0005's 4-digit budget (0..9999 whole USD/month)"@en.
mshape:EmploymentIncomeSubjectShape sh:property _:n3-379.
`,
  "encounter-record": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix fhir: <http://hl7.org/fhir/>.

mshape:EncounterRecordShape a sh:NodeShape;
    sh:targetClass fhir:Encounter;
    sh:closed true.
_:n3-380 sh:path rdf:type.
_:n3-381 rdf:first fhir:Encounter;
    rdf:rest rdf:nil.
_:n3-380 sh:in _:n3-381.
mshape:EncounterRecordShape sh:property _:n3-380.
_:n3-382 sh:path fhir:actualPeriod;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirPeriodShape.
mshape:EncounterRecordShape sh:property _:n3-382.
_:n3-383 sh:path fhir:id;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirIdShape.
mshape:EncounterRecordShape sh:property _:n3-383.
_:n3-384 sh:path fhir:nodeRole;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-385 rdf:first fhir:treeRoot;
    rdf:rest rdf:nil.
_:n3-384 sh:in _:n3-385.
mshape:EncounterRecordShape sh:property _:n3-384.
_:n3-386 sh:path fhir:serviceProvider;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:EncounterRecordShape sh:property _:n3-386.
_:n3-387 sh:path fhir:status;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:EncounterRecordShape sh:property _:n3-387.
_:n3-389 rdf:first fhir:status;
    rdf:rest _:n3-390.
_:n3-390 rdf:first fhir:v;
    rdf:rest rdf:nil.
_:n3-388 sh:path _:n3-389.
_:n3-391 rdf:first "cancelled";
    rdf:rest _:n3-392.
_:n3-392 rdf:first "completed";
    rdf:rest _:n3-393.
_:n3-393 rdf:first "in-progress";
    rdf:rest _:n3-394.
_:n3-394 rdf:first "planned";
    rdf:rest rdf:nil.
_:n3-388 sh:in _:n3-391;
    sh:message "For the consultation, use planned, in-progress, completed or cancelled."@en.
mshape:EncounterRecordShape sh:property _:n3-388.
_:n3-395 sh:path fhir:subject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:EncounterRecordShape sh:property _:n3-395.
`,
  "escrow-statement": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.
@prefix fibo-fbc-dae-dbt: <https://spec.edmcouncil.org/fibo/ontology/FBC/DebtAndEquities/Debt/>.

mshape:EscrowAccountStatementShape a sh:NodeShape;
    sh:targetClass mort:EscrowAccountStatement;
    sh:closed true.
_:n3-396 sh:path rdf:type;
    sh:hasValue mort:EscrowAccountStatement.
mshape:EscrowAccountStatementShape sh:property _:n3-396.
_:n3-397 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:EscrowAccountStatementShape sh:property _:n3-397.
_:n3-398 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:EscrowAccountStatementShape sh:property _:n3-398.
_:n3-399 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:EscrowAccountStatementShape sh:property _:n3-399.
_:n3-400 sh:path mort:lineItem;
    sh:minCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:LineItemShape.
mshape:EscrowAccountStatementShape sh:property _:n3-400.
_:n3-401 sh:path mort:loanNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:EscrowAccountStatementShape sh:property _:n3-401.
_:n3-402 sh:path mort:monthlyEscrowPayment;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:EscrowAccountStatementShape sh:property _:n3-402.
_:n3-403 sh:path fibo-fbc-dae-dbt:hasBorrower;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:EscrowAccountStatementShape sh:property _:n3-403.
`,
  "evidence-of-insurance-credential": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix cred: <https://www.w3.org/2018/credentials#>.
@prefix sec: <https://w3id.org/security#>.

mshape:EvidenceOfInsuranceCredentialShape a sh:NodeShape;
    sh:targetClass mort:EvidenceOfInsuranceCredential;
    sh:closed true.
_:n3-404 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:EvidenceOfInsuranceCredentialShape sh:ignoredProperties _:n3-404.
_:n3-405 sh:path rdf:type;
    sh:hasValue mort:EvidenceOfInsuranceCredential.
mshape:EvidenceOfInsuranceCredentialShape sh:property _:n3-405.
_:n3-406 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:EvidenceOfInsuranceCredentialShape sh:property _:n3-406.
_:n3-407 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:EvidenceOfInsuranceCredentialShape sh:property _:n3-407.
_:n3-408 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:EvidenceOfInsuranceCredentialShape sh:property _:n3-408.
_:n3-409 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:EvidenceOfInsuranceSubjectShape.
mshape:EvidenceOfInsuranceCredentialShape sh:property _:n3-409.
_:n3-410 sh:path cred:evidence;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI.
mshape:EvidenceOfInsuranceCredentialShape sh:property _:n3-410.
_:n3-411 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:EvidenceOfInsuranceCredentialShape sh:property _:n3-411.
_:n3-412 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:EvidenceOfInsuranceCredentialShape sh:property _:n3-412.
_:n3-413 sh:path cred:validFrom;
    sh:lessThan cred:validUntil;
    sh:message "valid until must be after valid from"@en.
mshape:EvidenceOfInsuranceCredentialShape sh:property _:n3-413.
_:n3-414 sh:path cred:validUntil;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:EvidenceOfInsuranceCredentialShape sh:property _:n3-414.
mshape:EvidenceOfInsuranceSubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-415 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:EvidenceOfInsuranceSubjectShape sh:ignoredProperties _:n3-415.
_:n3-416 sh:path schema:identifier;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:EvidenceOfInsuranceSubjectShape sh:property _:n3-416.
_:n3-417 sh:path schema:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:EvidenceOfInsuranceSubjectShape sh:property _:n3-417.
_:n3-418 sh:path schema:validFrom;
    sh:lessThan schema:validThrough;
    sh:message "valid through must be after valid from"@en.
mshape:EvidenceOfInsuranceSubjectShape sh:property _:n3-418.
_:n3-419 sh:path schema:validThrough;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:EvidenceOfInsuranceSubjectShape sh:property _:n3-419.
_:n3-420 sh:path mort:annualPremium;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:EvidenceOfInsuranceSubjectShape sh:property _:n3-420.
_:n3-421 sh:path mort:deductible;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:EvidenceOfInsuranceSubjectShape sh:property _:n3-421.
_:n3-422 sh:path mort:dwellingCoverage;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:EvidenceOfInsuranceSubjectShape sh:property _:n3-422.
_:n3-423 sh:path mort:loanNumber;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:EvidenceOfInsuranceSubjectShape sh:property _:n3-423.
_:n3-424 sh:path mort:mortgageeClause;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:EvidenceOfInsuranceSubjectShape sh:property _:n3-424.
_:n3-425 sh:path mort:subjectProperty;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PropertyShape.
mshape:EvidenceOfInsuranceSubjectShape sh:property _:n3-425.
`,
  "fhir-support": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix fhir: <http://hl7.org/fhir/>.

mshape:FhirStringShape a sh:NodeShape;
    sh:closed true.
_:n3-426 sh:path fhir:v;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:FhirStringShape sh:property _:n3-426.
mshape:FhirIdShape a sh:NodeShape;
    sh:closed true.
_:n3-427 sh:path fhir:v;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^([A-Za-z0-9.-]{1,64})$".
mshape:FhirIdShape sh:property _:n3-427.
mshape:FhirDateTimeShape a sh:NodeShape;
    sh:closed true.
_:n3-428 sh:path fhir:v;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:FhirDateTimeShape sh:property _:n3-428.
mshape:FhirUriShape a sh:NodeShape;
    sh:closed true.
_:n3-429 sh:path fhir:v;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:anyURI.
mshape:FhirUriShape sh:property _:n3-429.
mshape:FhirDecimalShape a sh:NodeShape;
    sh:closed true.
_:n3-430 sh:path fhir:v;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal;
    sh:minInclusive 0.0.
mshape:FhirDecimalShape sh:property _:n3-430.
mshape:FhirCodingShape a sh:NodeShape;
    sh:closed true.
_:n3-431 sh:path fhir:code;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:FhirCodingShape sh:property _:n3-431.
_:n3-432 sh:path fhir:display;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:FhirCodingShape sh:property _:n3-432.
_:n3-433 sh:path fhir:system;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirUriShape.
mshape:FhirCodingShape sh:property _:n3-433.
mshape:FhirCodeableConceptShape a sh:NodeShape;
    sh:closed true.
_:n3-434 sh:path fhir:coding;
    sh:maxCount 1.
mshape:FhirCodeableConceptShape sh:property _:n3-434.
_:n3-436 rdf:first fhir:coding;
    rdf:rest _:n3-437.
_:n3-437 rdf:first _:n3-438.
_:n3-438 sh:zeroOrMorePath rdf:rest.
_:n3-437 rdf:rest _:n3-439.
_:n3-439 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-435 sh:path _:n3-436;
    sh:node mshape:FhirCodingShape.
mshape:FhirCodeableConceptShape sh:property _:n3-435.
_:n3-440 sh:path fhir:text;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:FhirCodeableConceptShape sh:property _:n3-440.
mshape:FhirRxNormCodingShape a sh:NodeShape;
    sh:node mshape:FhirCodingShape.
_:n3-442 rdf:first fhir:system;
    rdf:rest _:n3-443.
_:n3-443 rdf:first fhir:v;
    rdf:rest rdf:nil.
_:n3-441 sh:path _:n3-442.
_:n3-444 rdf:first "http://www.nlm.nih.gov/research/umls/rxnorm"^^xsd:anyURI;
    rdf:rest rdf:nil.
_:n3-441 sh:in _:n3-444;
    sh:message "Use the RxNorm coding system for medicines and allergens."@en.
mshape:FhirRxNormCodingShape sh:property _:n3-441.
mshape:FhirRxNormConceptShape a sh:NodeShape;
    sh:closed true.
_:n3-445 sh:path fhir:coding;
    sh:minCount 1;
    sh:maxCount 1.
mshape:FhirRxNormConceptShape sh:property _:n3-445.
_:n3-447 rdf:first fhir:coding;
    rdf:rest _:n3-448.
_:n3-448 rdf:first _:n3-449.
_:n3-449 sh:zeroOrMorePath rdf:rest.
_:n3-448 rdf:rest _:n3-450.
_:n3-450 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-446 sh:path _:n3-447;
    sh:minCount 1;
    sh:node mshape:FhirRxNormCodingShape.
mshape:FhirRxNormConceptShape sh:property _:n3-446.
_:n3-451 sh:path fhir:text;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:FhirRxNormConceptShape sh:property _:n3-451.
mshape:FhirReferenceShape a sh:NodeShape;
    sh:closed true.
_:n3-452 sh:path fhir:display;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:FhirReferenceShape sh:property _:n3-452.
_:n3-453 sh:path fhir:link;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:FhirReferenceShape sh:property _:n3-453.
_:n3-454 sh:path fhir:reference;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:FhirReferenceShape sh:property _:n3-454.
mshape:FhirLinkedReferenceShape a sh:NodeShape;
    sh:node mshape:FhirReferenceShape.
_:n3-455 sh:path fhir:link;
    sh:minCount 1;
    sh:nodeKind sh:BlankNodeOrIRI.
mshape:FhirLinkedReferenceShape sh:property _:n3-455.
_:n3-456 sh:path fhir:reference;
    sh:minCount 1;
    sh:nodeKind sh:BlankNodeOrIRI.
mshape:FhirLinkedReferenceShape sh:property _:n3-456.
mshape:FhirMedicineShape a sh:NodeShape;
    sh:closed true.
_:n3-457 sh:path fhir:concept;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirRxNormConceptShape.
mshape:FhirMedicineShape sh:property _:n3-457.
mshape:FhirDosageShape a sh:NodeShape;
    sh:closed true.
_:n3-458 sh:path fhir:text;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:FhirDosageShape sh:property _:n3-458.
mshape:FhirAnnotationShape a sh:NodeShape;
    sh:closed true.
_:n3-459 sh:path fhir:text;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:FhirAnnotationShape sh:property _:n3-459.
mshape:FhirQuantityShape a sh:NodeShape;
    sh:closed true.
_:n3-460 sh:path fhir:unit;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:FhirQuantityShape sh:property _:n3-460.
_:n3-461 sh:path fhir:value;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirDecimalShape.
mshape:FhirQuantityShape sh:property _:n3-461.
mshape:FhirPeriodShape a sh:NodeShape;
    sh:closed true.
_:n3-462 sh:path fhir:end;
    sh:maxCount 1;
    sh:node mshape:FhirDateTimeShape.
mshape:FhirPeriodShape sh:property _:n3-462.
_:n3-463 sh:path fhir:start;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirDateTimeShape.
mshape:FhirPeriodShape sh:property _:n3-463.
`,
  "identity-credential": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix cred: <https://www.w3.org/2018/credentials#>.
@prefix sec: <https://w3id.org/security#>.

mshape:IdentityCredentialShape a sh:NodeShape;
    sh:targetClass mort:IdentityCredential;
    sh:closed true.
_:n3-464 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:IdentityCredentialShape sh:ignoredProperties _:n3-464.
_:n3-465 sh:path rdf:type;
    sh:hasValue mort:IdentityCredential.
mshape:IdentityCredentialShape sh:property _:n3-465.
_:n3-466 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:IdentityCredentialShape sh:property _:n3-466.
_:n3-467 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:IdentityCredentialShape sh:property _:n3-467.
_:n3-468 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:IdentityCredentialShape sh:property _:n3-468.
_:n3-469 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:IdentitySubjectShape.
mshape:IdentityCredentialShape sh:property _:n3-469.
_:n3-470 sh:path cred:evidence;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI.
mshape:IdentityCredentialShape sh:property _:n3-470.
_:n3-471 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:IdentityCredentialShape sh:property _:n3-471.
_:n3-472 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:IdentityCredentialShape sh:property _:n3-472.
_:n3-473 sh:path cred:validFrom;
    sh:lessThan cred:validUntil;
    sh:message "valid until must be after valid from"@en.
mshape:IdentityCredentialShape sh:property _:n3-473.
_:n3-474 sh:path cred:validUntil;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:IdentityCredentialShape sh:property _:n3-474.
mshape:IdentitySubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-475 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:IdentitySubjectShape sh:ignoredProperties _:n3-475.
_:n3-476 sh:path schema:address;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PostalAddressShape.
mshape:IdentitySubjectShape sh:property _:n3-476.
_:n3-477 sh:path schema:birthDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:IdentitySubjectShape sh:property _:n3-477.
_:n3-478 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:IdentitySubjectShape sh:property _:n3-478.
_:n3-479 sh:path mort:taxIdLast4;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^([0-9]{4})$";
    sh:message "taxIdLast4 is exactly four digits; the full identifier never enters the pod"@en.
mshape:IdentitySubjectShape sh:property _:n3-479.
`,
  "inbox-message": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix dcterms: <http://purl.org/dc/terms/>.
@prefix as: <https://www.w3.org/ns/activitystreams#>.

mshape:InboxMessageShape a sh:NodeShape;
    sh:targetClass as:Announce;
    sh:closed true.
_:n3-480 sh:path rdf:type;
    sh:hasValue as:Announce.
mshape:InboxMessageShape sh:property _:n3-480.
_:n3-481 sh:path dcterms:type;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-482 rdf:first mort:MessageKind-AppraisalDelivery;
    rdf:rest _:n3-483.
_:n3-483 rdf:first mort:MessageKind-CasefileSubmission;
    rdf:rest _:n3-484.
_:n3-484 rdf:first mort:MessageKind-ClosingConfirmation;
    rdf:rest _:n3-485.
_:n3-485 rdf:first mort:MessageKind-ClosingInstructions;
    rdf:rest _:n3-486.
_:n3-486 rdf:first mort:MessageKind-CommitmentDelivery;
    rdf:rest _:n3-487.
_:n3-487 rdf:first mort:MessageKind-CreditReportDelivery;
    rdf:rest _:n3-488.
_:n3-488 rdf:first mort:MessageKind-CreditReportOrder;
    rdf:rest _:n3-489.
_:n3-489 rdf:first mort:MessageKind-FindingsDelivery;
    rdf:rest _:n3-490.
_:n3-490 rdf:first mort:MessageKind-LoanDelivery;
    rdf:rest _:n3-491.
_:n3-491 rdf:first mort:MessageKind-PayoutConfirmation;
    rdf:rest _:n3-492.
_:n3-492 rdf:first mort:MessageKind-PurchaseConfirmation;
    rdf:rest _:n3-493.
_:n3-493 rdf:first mort:MessageKind-RecordingConfirmation;
    rdf:rest _:n3-494.
_:n3-494 rdf:first mort:MessageKind-RecordingSubmission;
    rdf:rest _:n3-495.
_:n3-495 rdf:first mort:MessageKind-RefreshDelivery;
    rdf:rest _:n3-496.
_:n3-496 rdf:first mort:MessageKind-RefreshRequest;
    rdf:rest _:n3-497.
_:n3-497 rdf:first mort:MessageKind-RepairAuthorisation;
    rdf:rest _:n3-498.
_:n3-498 rdf:first mort:MessageKind-RepairCompletion;
    rdf:rest _:n3-499.
_:n3-499 rdf:first mort:MessageKind-RepairReferral;
    rdf:rest _:n3-500.
_:n3-500 rdf:first mort:MessageKind-RepaymentFurnishing;
    rdf:rest _:n3-501.
_:n3-501 rdf:first mort:MessageKind-ScoreDelivery;
    rdf:rest _:n3-502.
_:n3-502 rdf:first mort:MessageKind-ScoreInquiry;
    rdf:rest _:n3-503.
_:n3-503 rdf:first mort:MessageKind-ServiceOrder;
    rdf:rest _:n3-504.
_:n3-504 rdf:first mort:MessageKind-ServicingBoarding;
    rdf:rest rdf:nil.
_:n3-481 sh:in _:n3-482;
    sh:message "dcterms:type must be a concept from mort:MessageKindScheme"@en.
mshape:InboxMessageShape sh:property _:n3-481.
_:n3-505 sh:path mort:loanNumber;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:InboxMessageShape sh:property _:n3-505.
_:n3-506 sh:path as:actor;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:InboxMessageShape sh:property _:n3-506.
_:n3-507 sh:path as:inReplyTo;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:InboxMessageShape sh:property _:n3-507.
_:n3-508 sh:path as:object;
    sh:nodeKind sh:IRI.
mshape:InboxMessageShape sh:property _:n3-508.
_:n3-509 sh:path as:published;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:InboxMessageShape sh:property _:n3-509.
_:n3-510 sh:path as:summary;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:InboxMessageShape sh:property _:n3-510.
`,
  "kyb-beneficial-ownership-credential": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix cred: <https://www.w3.org/2018/credentials#>.
@prefix sec: <https://w3id.org/security#>.
@prefix fibo-be-oac-opty: <https://spec.edmcouncil.org/fibo/ontology/BE/OwnershipAndControl/OwnershipParties/>.

mshape:BeneficialOwnershipCredentialShape a sh:NodeShape;
    sh:targetClass mort:BeneficialOwnershipCredential;
    sh:closed true.
_:n3-511 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:BeneficialOwnershipCredentialShape sh:ignoredProperties _:n3-511.
_:n3-512 sh:path rdf:type;
    sh:hasValue mort:BeneficialOwnershipCredential.
mshape:BeneficialOwnershipCredentialShape sh:property _:n3-512.
_:n3-513 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:BeneficialOwnershipCredentialShape sh:property _:n3-513.
_:n3-514 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:BeneficialOwnershipCredentialShape sh:property _:n3-514.
_:n3-515 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:BeneficialOwnershipCredentialShape sh:property _:n3-515.
_:n3-516 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:BeneficialOwnershipSubjectShape.
mshape:BeneficialOwnershipCredentialShape sh:property _:n3-516.
_:n3-517 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:BeneficialOwnershipCredentialShape sh:property _:n3-517.
_:n3-518 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:BeneficialOwnershipCredentialShape sh:property _:n3-518.
_:n3-519 sh:path cred:validFrom;
    sh:lessThan cred:validUntil;
    sh:message "valid until must be after valid from"@en.
mshape:BeneficialOwnershipCredentialShape sh:property _:n3-519.
_:n3-520 sh:path cred:validUntil;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:BeneficialOwnershipCredentialShape sh:property _:n3-520.
mshape:BeneficialOwnershipSubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-521 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:BeneficialOwnershipSubjectShape sh:ignoredProperties _:n3-521.
_:n3-522 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:BeneficialOwnershipSubjectShape sh:property _:n3-522.
_:n3-523 sh:path fibo-be-oac-opty:hasDirectOwnership;
    sh:minCount 1;
    sh:maxCount 8;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:EntityOwnershipShape;
    sh:message "between one and eight direct owners (the completeness circuit has eight slots)"@en.
mshape:BeneficialOwnershipSubjectShape sh:property _:n3-523.
`,
  "kyb-cdd-decision-record": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.

mshape:CddDecisionRecordShape a sh:NodeShape;
    sh:targetClass mort:CddDecisionRecord;
    sh:closed true.
_:n3-524 sh:path rdf:type;
    sh:hasValue mort:CddDecisionRecord.
mshape:CddDecisionRecordShape sh:property _:n3-524.
_:n3-525 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:CddDecisionRecordShape sh:property _:n3-525.
_:n3-526 sh:path dcterms:subject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:message "the customer entity's WebID"@en.
mshape:CddDecisionRecordShape sh:property _:n3-526.
_:n3-527 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:CddDecisionRecordShape sh:property _:n3-527.
_:n3-528 sh:path mort:cddCheckDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:CddDecisionRecordShape sh:property _:n3-528.
_:n3-529 sh:path mort:cddDecisionStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-530 rdf:first mort:CddDecisionStatus-Declined;
    rdf:rest _:n3-531.
_:n3-531 rdf:first mort:CddDecisionStatus-Opened;
    rdf:rest _:n3-532.
_:n3-532 rdf:first mort:CddDecisionStatus-PendingReview;
    rdf:rest rdf:nil.
_:n3-529 sh:in _:n3-530.
mshape:CddDecisionRecordShape sh:property _:n3-529.
_:n3-533 sh:path mort:checkedCredential;
    sh:minCount 1;
    sh:nodeKind sh:IRI.
mshape:CddDecisionRecordShape sh:property _:n3-533.
_:n3-534 sh:path mort:controlPerson;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:CddDecisionRecordShape sh:property _:n3-534.
_:n3-535 sh:path mort:identifiedBeneficialOwner;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:CddDecisionRecordShape sh:property _:n3-535.
`,
  "kyb-common": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix cmns-txt: <https://www.omg.org/spec/Commons/TextDatatype/>.
@prefix fibo-be-le-lei: <https://spec.edmcouncil.org/fibo/ontology/BE/LegalEntities/LEIEntities/>.
@prefix fibo-be-oac-exec: <https://spec.edmcouncil.org/fibo/ontology/BE/OwnershipAndControl/Executives/>.
@prefix fibo-be-oac-opty: <https://spec.edmcouncil.org/fibo/ontology/BE/OwnershipAndControl/OwnershipParties/>.

mshape:LegalEntityIdentifierShape a sh:NodeShape;
    sh:closed true.
_:n3-536 sh:path rdf:type;
    sh:hasValue fibo-be-le-lei:LegalEntityIdentifier.
mshape:LegalEntityIdentifierShape sh:property _:n3-536.
_:n3-537 sh:path mort:isIllustrativeLei;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:boolean;
    sh:hasValue true;
    sh:message "every LEI in the demo is a flagged illustrative value, never a real GLEIF-issued one"@en.
mshape:LegalEntityIdentifierShape sh:property _:n3-537.
_:n3-538 sh:path cmns-txt:hasTextValue;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^([0-9A-Z]{18}[0-9]{2})$";
    sh:message "an LEI is 20 characters (ISO 17442): 18 alphanumerics and two check digits"@en.
mshape:LegalEntityIdentifierShape sh:property _:n3-538.
mshape:EntityOwnershipShape a sh:NodeShape;
    sh:closed true.
_:n3-539 sh:path rdf:type;
    sh:hasValue fibo-be-oac-opty:EntityOwnership.
mshape:EntityOwnershipShape sh:property _:n3-539.
_:n3-540 sh:path mort:ownershipPercentageBps;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 0;
    sh:maxInclusive 10000.
mshape:EntityOwnershipShape sh:property _:n3-540.
_:n3-541 sh:path fibo-be-le-lei:hasOwnershipPercentage;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal;
    sh:minInclusive 0.0;
    sh:maxInclusive 100.0.
mshape:EntityOwnershipShape sh:property _:n3-541.
_:n3-542 sh:path fibo-be-oac-opty:hasOwningEntity;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:EntityOwnerShape.
mshape:EntityOwnershipShape sh:property _:n3-542.
mshape:EntityOwnerShape a sh:NodeShape;
    sh:closed true.
_:n3-543 sh:path rdf:type;
    sh:hasValue schema:Person.
mshape:EntityOwnerShape sh:property _:n3-543.
_:n3-544 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:EntityOwnerShape sh:property _:n3-544.
mshape:AuthorisedOfficerShape a sh:NodeShape;
    sh:closed true.
_:n3-545 sh:path rdf:type;
    sh:hasValue schema:Person.
mshape:AuthorisedOfficerShape sh:property _:n3-545.
_:n3-546 sh:path rdf:type;
    sh:hasValue fibo-be-oac-exec:CorporateOfficer.
mshape:AuthorisedOfficerShape sh:property _:n3-546.
_:n3-547 sh:path rdf:type;
    sh:hasValue fibo-be-oac-exec:Signatory.
mshape:AuthorisedOfficerShape sh:property _:n3-547.
_:n3-548 sh:path schema:jobTitle;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:AuthorisedOfficerShape sh:property _:n3-548.
_:n3-549 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:AuthorisedOfficerShape sh:property _:n3-549.
`,
  "kyb-officer-authorisation-credential": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix cred: <https://www.w3.org/2018/credentials#>.
@prefix sec: <https://w3id.org/security#>.
@prefix fibo-be-oac-exec: <https://spec.edmcouncil.org/fibo/ontology/BE/OwnershipAndControl/Executives/>.

mshape:OfficerAuthorisationCredentialShape a sh:NodeShape;
    sh:targetClass mort:OfficerAuthorisationCredential;
    sh:closed true.
_:n3-550 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:OfficerAuthorisationCredentialShape sh:ignoredProperties _:n3-550.
_:n3-551 sh:path rdf:type;
    sh:hasValue mort:OfficerAuthorisationCredential.
mshape:OfficerAuthorisationCredentialShape sh:property _:n3-551.
_:n3-552 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:OfficerAuthorisationCredentialShape sh:property _:n3-552.
_:n3-553 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:OfficerAuthorisationCredentialShape sh:property _:n3-553.
_:n3-554 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:OfficerAuthorisationCredentialShape sh:property _:n3-554.
_:n3-555 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:OfficerAuthorisationSubjectShape.
mshape:OfficerAuthorisationCredentialShape sh:property _:n3-555.
_:n3-556 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:OfficerAuthorisationCredentialShape sh:property _:n3-556.
_:n3-557 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:OfficerAuthorisationCredentialShape sh:property _:n3-557.
_:n3-558 sh:path cred:validFrom;
    sh:lessThan cred:validUntil;
    sh:message "valid until must be after valid from"@en.
mshape:OfficerAuthorisationCredentialShape sh:property _:n3-558.
_:n3-559 sh:path cred:validUntil;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:OfficerAuthorisationCredentialShape sh:property _:n3-559.
mshape:OfficerAuthorisationSubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-560 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:OfficerAuthorisationSubjectShape sh:ignoredProperties _:n3-560.
_:n3-561 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:OfficerAuthorisationSubjectShape sh:property _:n3-561.
_:n3-562 sh:path fibo-be-oac-exec:hasCorporateOfficer;
    sh:minCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:AuthorisedOfficerShape.
mshape:OfficerAuthorisationSubjectShape sh:property _:n3-562.
`,
  "kyb-organisational-identity-credential": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix cred: <https://www.w3.org/2018/credentials#>.
@prefix sec: <https://w3id.org/security#>.
@prefix cmns-id: <https://www.omg.org/spec/Commons/Identifiers/>.
@prefix fibo-be-le-lei: <https://spec.edmcouncil.org/fibo/ontology/BE/LegalEntities/LEIEntities/>.
@prefix fibo-be-le-lp: <https://spec.edmcouncil.org/fibo/ontology/BE/LegalEntities/LegalPersons/>.

mshape:OrganisationalIdentityCredentialShape a sh:NodeShape;
    sh:targetClass mort:OrganisationalIdentityCredential;
    sh:closed true.
_:n3-563 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:OrganisationalIdentityCredentialShape sh:ignoredProperties _:n3-563.
_:n3-564 sh:path rdf:type;
    sh:hasValue mort:OrganisationalIdentityCredential.
mshape:OrganisationalIdentityCredentialShape sh:property _:n3-564.
_:n3-565 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:OrganisationalIdentityCredentialShape sh:property _:n3-565.
_:n3-566 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:OrganisationalIdentityCredentialShape sh:property _:n3-566.
_:n3-567 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:OrganisationalIdentityCredentialShape sh:property _:n3-567.
_:n3-568 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:OrganisationalIdentitySubjectShape.
mshape:OrganisationalIdentityCredentialShape sh:property _:n3-568.
_:n3-569 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:OrganisationalIdentityCredentialShape sh:property _:n3-569.
_:n3-570 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:OrganisationalIdentityCredentialShape sh:property _:n3-570.
_:n3-571 sh:path cred:validFrom;
    sh:lessThan cred:validUntil;
    sh:message "valid until must be after valid from"@en.
mshape:OrganisationalIdentityCredentialShape sh:property _:n3-571.
_:n3-572 sh:path cred:validUntil;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:OrganisationalIdentityCredentialShape sh:property _:n3-572.
mshape:OrganisationalIdentitySubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-573 sh:path rdf:type;
    sh:hasValue schema:Organization.
mshape:OrganisationalIdentitySubjectShape sh:property _:n3-573.
_:n3-574 sh:path rdf:type;
    sh:hasValue fibo-be-le-lp:BusinessEntity.
mshape:OrganisationalIdentitySubjectShape sh:property _:n3-574.
_:n3-575 sh:path rdf:type;
    sh:hasValue fibo-be-le-lei:LEIRegisteredEntity.
mshape:OrganisationalIdentitySubjectShape sh:property _:n3-575.
_:n3-576 sh:path schema:address;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PostalAddressShape.
mshape:OrganisationalIdentitySubjectShape sh:property _:n3-576.
_:n3-577 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:OrganisationalIdentitySubjectShape sh:property _:n3-577.
_:n3-578 sh:path fibo-be-le-lei:hasLegalForm;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-579 rdf:first mort:EntityLegalForm-Corp;
    rdf:rest _:n3-580.
_:n3-580 rdf:first mort:EntityLegalForm-LLC;
    rdf:rest _:n3-581.
_:n3-581 rdf:first mort:EntityLegalForm-LLP;
    rdf:rest rdf:nil.
_:n3-578 sh:in _:n3-579.
mshape:OrganisationalIdentitySubjectShape sh:property _:n3-578.
_:n3-582 sh:path cmns-id:isIdentifiedBy;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:LegalEntityIdentifierShape.
mshape:OrganisationalIdentitySubjectShape sh:property _:n3-582.
`,
  "kyc-attestation-credential": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.
@prefix cred: <https://www.w3.org/2018/credentials#>.
@prefix sec: <https://w3id.org/security#>.

mshape:KycAttestationCredentialShape a sh:NodeShape;
    sh:targetClass mort:KycAttestationCredential;
    sh:closed true.
_:n3-583 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:KycAttestationCredentialShape sh:ignoredProperties _:n3-583.
_:n3-584 sh:path rdf:type;
    sh:hasValue mort:KycAttestationCredential.
mshape:KycAttestationCredentialShape sh:property _:n3-584.
_:n3-585 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:KycAttestationCredentialShape sh:property _:n3-585.
_:n3-586 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:KycAttestationCredentialShape sh:property _:n3-586.
_:n3-587 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape;
    sh:message "a KYC attestation must carry a status entry so its issuer can withdraw it"@en.
mshape:KycAttestationCredentialShape sh:property _:n3-587.
_:n3-588 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:KycAttestationSubjectShape.
mshape:KycAttestationCredentialShape sh:property _:n3-588.
_:n3-589 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:KycAttestationCredentialShape sh:property _:n3-589.
_:n3-590 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:KycAttestationCredentialShape sh:property _:n3-590.
_:n3-591 sh:path cred:validFrom;
    sh:lessThan cred:validUntil;
    sh:message "valid until must be after valid from"@en.
mshape:KycAttestationCredentialShape sh:property _:n3-591.
_:n3-592 sh:path cred:validUntil;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime;
    sh:message "a KYC attestation must say when it lapses"@en.
mshape:KycAttestationCredentialShape sh:property _:n3-592.
mshape:KycAttestationSubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-593 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:KycAttestationSubjectShape sh:ignoredProperties _:n3-593.
_:n3-594 sh:path schema:address;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PostalAddressShape.
mshape:KycAttestationSubjectShape sh:property _:n3-594.
_:n3-595 sh:path schema:birthDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:KycAttestationSubjectShape sh:property _:n3-595.
_:n3-596 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:KycAttestationSubjectShape sh:property _:n3-596.
_:n3-597 sh:path mort:identityCheck;
    sh:minCount 1;
    sh:maxCount 8;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:IdentityCheckShape;
    sh:message "a KYC attestation names at least one check it ran"@en.
mshape:KycAttestationSubjectShape sh:property _:n3-597.
mshape:IdentityCheckShape a sh:NodeShape;
    sh:closed true.
_:n3-598 sh:path rdf:type;
    sh:hasValue mort:IdentityCheck.
mshape:IdentityCheckShape sh:property _:n3-598.
_:n3-599 sh:path dcterms:date;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:IdentityCheckShape sh:property _:n3-599.
_:n3-600 sh:path schema:description;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1;
    sh:maxLength 200.
mshape:IdentityCheckShape sh:property _:n3-600.
_:n3-601 sh:path mort:checkMethod;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-602 rdf:first mort:IdentityCheckMethod-Documentary;
    rdf:rest _:n3-603.
_:n3-603 rdf:first mort:IdentityCheckMethod-GovernmentList;
    rdf:rest _:n3-604.
_:n3-604 rdf:first mort:IdentityCheckMethod-NonDocumentary;
    rdf:rest rdf:nil.
_:n3-601 sh:in _:n3-602.
mshape:IdentityCheckShape sh:property _:n3-601.
_:n3-605 sh:path mort:checkedAttribute;
    sh:minCount 1;
    sh:maxCount 4;
    sh:nodeKind sh:IRI.
_:n3-606 rdf:first schema:address;
    rdf:rest _:n3-607.
_:n3-607 rdf:first schema:birthDate;
    rdf:rest _:n3-608.
_:n3-608 rdf:first schema:name;
    rdf:rest _:n3-609.
_:n3-609 rdf:first mort:taxIdLast4;
    rdf:rest rdf:nil.
_:n3-605 sh:in _:n3-606.
mshape:IdentityCheckShape sh:property _:n3-605.
_:n3-610 sh:path rdf:type;
    sh:minCount 1;
    sh:maxCount 1;
    sh:hasValue mort:IdentityCheck.
mshape:IdentityCheckShape sh:property _:n3-610.
`,
  "loan-application": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix dcterms: <http://purl.org/dc/terms/>.
@prefix fibo-fnd-arr-rep: <https://spec.edmcouncil.org/fibo/ontology/FND/Arrangements/Reporting/>.
@prefix fibo-loan-ln-app: <https://spec.edmcouncil.org/fibo/ontology/LOAN/LoansGeneral/LoanApplications/>.
@prefix fibo-loan-reln-org: <https://spec.edmcouncil.org/fibo/ontology/LOAN/RealEstateLoans/MortgageOrigination/>.

mshape:LoanApplicationShape a sh:NodeShape;
    sh:targetClass fibo-loan-ln-app:LoanApplication;
    sh:closed true.
_:n3-611 rdf:first _:n3-612.
_:n3-613 rdf:first _:n3-614.
_:n3-614 sh:path dcterms:type;
    sh:qualifiedMaxCount 0.
_:n3-616 rdf:first fibo-loan-reln-org:CashOutStatus-CashOut;
    rdf:rest _:n3-617.
_:n3-617 rdf:first fibo-loan-reln-org:CashOutStatus-LimitedCashOut;
    rdf:rest _:n3-618.
_:n3-618 rdf:first fibo-loan-reln-org:CashOutStatus-NoCashOut;
    rdf:rest rdf:nil.
_:n3-615 sh:in _:n3-616.
_:n3-614 sh:qualifiedValueShape _:n3-615.
_:n3-613 rdf:rest _:n3-619.
_:n3-619 rdf:first _:n3-620.
_:n3-620 sh:path dcterms:type;
    sh:qualifiedMinCount 1.
_:n3-622 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-LoanRefinancing;
    rdf:rest rdf:nil.
_:n3-621 sh:in _:n3-622.
_:n3-620 sh:qualifiedValueShape _:n3-621.
_:n3-619 rdf:rest rdf:nil.
_:n3-612 sh:or _:n3-613;
    sh:message "Only a refinance can have a cash-out status."@en.
_:n3-611 rdf:rest _:n3-623.
_:n3-623 rdf:first _:n3-624.
_:n3-625 rdf:first _:n3-626.
_:n3-626 sh:path dcterms:type;
    sh:qualifiedMaxCount 0.
_:n3-628 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-LoanRefinancing;
    rdf:rest rdf:nil.
_:n3-627 sh:in _:n3-628.
_:n3-626 sh:qualifiedValueShape _:n3-627.
_:n3-625 rdf:rest _:n3-629.
_:n3-629 rdf:first _:n3-630.
_:n3-630 sh:path dcterms:type;
    sh:qualifiedMinCount 1.
_:n3-632 rdf:first fibo-loan-reln-org:CashOutStatus-CashOut;
    rdf:rest _:n3-633.
_:n3-633 rdf:first fibo-loan-reln-org:CashOutStatus-LimitedCashOut;
    rdf:rest _:n3-634.
_:n3-634 rdf:first fibo-loan-reln-org:CashOutStatus-NoCashOut;
    rdf:rest rdf:nil.
_:n3-631 sh:in _:n3-632.
_:n3-630 sh:qualifiedValueShape _:n3-631.
_:n3-629 rdf:rest rdf:nil.
_:n3-624 sh:or _:n3-625;
    sh:message "A refinance needs a cash-out status."@en.
_:n3-623 rdf:rest rdf:nil.
mshape:LoanApplicationShape sh:and _:n3-611.
_:n3-635 sh:path rdf:type;
    sh:hasValue fibo-loan-ln-app:LoanApplication.
mshape:LoanApplicationShape sh:property _:n3-635.
_:n3-636 sh:path dcterms:created;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:LoanApplicationShape sh:property _:n3-636.
_:n3-637 sh:path dcterms:type;
    sh:qualifiedMaxCount 1;
    sh:qualifiedMinCount 1.
_:n3-639 rdf:first fibo-loan-reln-org:AmortizationType-adjustableRate;
    rdf:rest _:n3-640.
_:n3-640 rdf:first fibo-loan-reln-org:AmortizationType-fixedRate;
    rdf:rest _:n3-641.
_:n3-641 rdf:first fibo-loan-reln-org:AmortizationType-graduatedPayment;
    rdf:rest _:n3-642.
_:n3-642 rdf:first fibo-loan-reln-org:AmortizationType-graduatedPaymentAdjustable;
    rdf:rest _:n3-643.
_:n3-643 rdf:first fibo-loan-reln-org:AmortizationType-growingEquity;
    rdf:rest _:n3-644.
_:n3-644 rdf:first fibo-loan-reln-org:AmortizationType-rateImprovement;
    rdf:rest _:n3-645.
_:n3-645 rdf:first fibo-loan-reln-org:AmortizationType-step;
    rdf:rest rdf:nil.
_:n3-638 sh:in _:n3-639.
_:n3-637 sh:qualifiedValueShape _:n3-638;
    sh:message "exactly one FIBO AmortizationType individual is required"@en.
mshape:LoanApplicationShape sh:property _:n3-637.
_:n3-646 sh:path dcterms:type;
    sh:minCount 3;
    sh:maxCount 4;
    sh:nodeKind sh:IRI.
_:n3-647 rdf:first fibo-loan-reln-org:AmortizationType-adjustableRate;
    rdf:rest _:n3-648.
_:n3-648 rdf:first fibo-loan-reln-org:AmortizationType-fixedRate;
    rdf:rest _:n3-649.
_:n3-649 rdf:first fibo-loan-reln-org:AmortizationType-graduatedPayment;
    rdf:rest _:n3-650.
_:n3-650 rdf:first fibo-loan-reln-org:AmortizationType-graduatedPaymentAdjustable;
    rdf:rest _:n3-651.
_:n3-651 rdf:first fibo-loan-reln-org:AmortizationType-growingEquity;
    rdf:rest _:n3-652.
_:n3-652 rdf:first fibo-loan-reln-org:AmortizationType-rateImprovement;
    rdf:rest _:n3-653.
_:n3-653 rdf:first fibo-loan-reln-org:AmortizationType-step;
    rdf:rest _:n3-654.
_:n3-654 rdf:first fibo-loan-reln-org:CashOutStatus-CashOut;
    rdf:rest _:n3-655.
_:n3-655 rdf:first fibo-loan-reln-org:CashOutStatus-LimitedCashOut;
    rdf:rest _:n3-656.
_:n3-656 rdf:first fibo-loan-reln-org:CashOutStatus-NoCashOut;
    rdf:rest _:n3-657.
_:n3-657 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-BusinessOrCommercial;
    rdf:rest _:n3-658.
_:n3-658 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-DwellingConstruction;
    rdf:rest _:n3-659.
_:n3-659 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-HomeImprovement;
    rdf:rest _:n3-660.
_:n3-660 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-LoanRefinancing;
    rdf:rest _:n3-661.
_:n3-661 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-MortgageModification;
    rdf:rest _:n3-662.
_:n3-662 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-RealPropertyPurchase;
    rdf:rest _:n3-663.
_:n3-663 rdf:first fibo-loan-reln-org:PropertyUsage-investment;
    rdf:rest _:n3-664.
_:n3-664 rdf:first fibo-loan-reln-org:PropertyUsage-primaryResidence;
    rdf:rest _:n3-665.
_:n3-665 rdf:first fibo-loan-reln-org:PropertyUsage-secondHome;
    rdf:rest rdf:nil.
_:n3-646 sh:in _:n3-647;
    sh:message "dcterms:type values must be URLA-aligned FIBO named individuals"@en.
mshape:LoanApplicationShape sh:property _:n3-646.
_:n3-666 sh:path dcterms:type;
    sh:qualifiedMaxCount 1.
_:n3-668 rdf:first fibo-loan-reln-org:CashOutStatus-CashOut;
    rdf:rest _:n3-669.
_:n3-669 rdf:first fibo-loan-reln-org:CashOutStatus-LimitedCashOut;
    rdf:rest _:n3-670.
_:n3-670 rdf:first fibo-loan-reln-org:CashOutStatus-NoCashOut;
    rdf:rest rdf:nil.
_:n3-667 sh:in _:n3-668.
_:n3-666 sh:qualifiedValueShape _:n3-667;
    sh:message "Choose at most one cash-out status."@en.
mshape:LoanApplicationShape sh:property _:n3-666.
_:n3-671 sh:path dcterms:type;
    sh:qualifiedMaxCount 1;
    sh:qualifiedMinCount 1.
_:n3-673 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-BusinessOrCommercial;
    rdf:rest _:n3-674.
_:n3-674 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-DwellingConstruction;
    rdf:rest _:n3-675.
_:n3-675 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-HomeImprovement;
    rdf:rest _:n3-676.
_:n3-676 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-LoanRefinancing;
    rdf:rest _:n3-677.
_:n3-677 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-MortgageModification;
    rdf:rest _:n3-678.
_:n3-678 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-RealPropertyPurchase;
    rdf:rest rdf:nil.
_:n3-672 sh:in _:n3-673.
_:n3-671 sh:qualifiedValueShape _:n3-672;
    sh:message "exactly one FIBO MortgageLoanPurpose individual is required"@en.
mshape:LoanApplicationShape sh:property _:n3-671.
_:n3-679 sh:path dcterms:type;
    sh:qualifiedMaxCount 1;
    sh:qualifiedMinCount 1.
_:n3-681 rdf:first fibo-loan-reln-org:PropertyUsage-investment;
    rdf:rest _:n3-682.
_:n3-682 rdf:first fibo-loan-reln-org:PropertyUsage-primaryResidence;
    rdf:rest _:n3-683.
_:n3-683 rdf:first fibo-loan-reln-org:PropertyUsage-secondHome;
    rdf:rest rdf:nil.
_:n3-680 sh:in _:n3-681.
_:n3-679 sh:qualifiedValueShape _:n3-680;
    sh:message "exactly one FIBO PropertyUsage individual is required"@en.
mshape:LoanApplicationShape sh:property _:n3-679.
_:n3-684 sh:path mort:loanTermMonths;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 12;
    sh:maxInclusive 480.
mshape:LoanApplicationShape sh:property _:n3-684.
_:n3-685 sh:path mort:subjectProperty;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PropertyShape.
mshape:LoanApplicationShape sh:property _:n3-685.
_:n3-686 sh:path fibo-fnd-arr-rep:isSubmittedBy;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:LoanApplicationShape sh:property _:n3-686.
_:n3-687 sh:path fibo-loan-ln-app:hasRequestedAmount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:LoanApplicationShape sh:property _:n3-687.
`,
  "loan-estimate": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.
@prefix fibo-fbc-dae-dbt: <https://spec.edmcouncil.org/fibo/ontology/FBC/DebtAndEquities/Debt/>.
@prefix fibo-loan-ln-ln: <https://spec.edmcouncil.org/fibo/ontology/LOAN/LoansGeneral/Loans/>.

mshape:LoanEstimateShape a sh:NodeShape;
    sh:targetClass mort:LoanEstimate;
    sh:closed true.
_:n3-688 sh:path rdf:type;
    sh:hasValue mort:LoanEstimate.
mshape:LoanEstimateShape sh:property _:n3-688.
_:n3-689 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:LoanEstimateShape sh:property _:n3-689.
_:n3-690 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:LoanEstimateShape sh:property _:n3-690.
_:n3-691 sh:path schema:expires;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:LoanEstimateShape sh:property _:n3-691.
_:n3-692 sh:path schema:interestRate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal;
    sh:minInclusive 0.0;
    sh:maxInclusive 25.0;
    sh:message "interestRate is the note rate in percent (e.g. 6.5)"@en.
mshape:LoanEstimateShape sh:property _:n3-692.
_:n3-693 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:LoanEstimateShape sh:property _:n3-693.
_:n3-694 sh:path mort:annualPercentageRate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal;
    sh:minInclusive 0.0;
    sh:maxInclusive 40.0.
mshape:LoanEstimateShape sh:property _:n3-694.
_:n3-695 sh:path mort:applicationDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:LoanEstimateShape sh:property _:n3-695.
_:n3-696 sh:path mort:applicationDate;
    sh:lessThan schema:expires;
    sh:message "the estimate must expire after the application date"@en.
mshape:LoanEstimateShape sh:property _:n3-696.
_:n3-697 sh:path mort:cashToClose;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:LoanEstimateShape sh:property _:n3-697.
_:n3-698 sh:path mort:estimatedTotalMonthlyPayment;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:LoanEstimateShape sh:property _:n3-698.
_:n3-699 sh:path mort:intentToProceedDate;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:LoanEstimateShape sh:property _:n3-699.
_:n3-700 sh:path mort:loanNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:LoanEstimateShape sh:property _:n3-700.
_:n3-701 sh:path mort:loanTermMonths;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 12;
    sh:maxInclusive 480.
mshape:LoanEstimateShape sh:property _:n3-701.
_:n3-702 sh:path mort:monthlyPrincipalAndInterest;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:LoanEstimateShape sh:property _:n3-702.
_:n3-703 sh:path mort:subjectProperty;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PropertyShape.
mshape:LoanEstimateShape sh:property _:n3-703.
_:n3-704 sh:path fibo-fbc-dae-dbt:hasBorrower;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:LoanEstimateShape sh:property _:n3-704.
_:n3-705 sh:path fibo-loan-ln-ln:hasPrincipalAmount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:LoanEstimateShape sh:property _:n3-705.
_:n3-706 sh:path fibo-loan-ln-ln:hasTotalClosingCosts;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:LoanEstimateShape sh:property _:n3-706.
`,
  "medication-dispense": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix fhir: <http://hl7.org/fhir/>.

mshape:MedicationDispenseShape a sh:NodeShape;
    sh:targetClass fhir:MedicationDispense;
    sh:closed true.
_:n3-707 sh:path rdf:type.
_:n3-708 rdf:first fhir:MedicationDispense;
    rdf:rest rdf:nil.
_:n3-707 sh:in _:n3-708.
mshape:MedicationDispenseShape sh:property _:n3-707.
_:n3-709 sh:path fhir:authorizingPrescription;
    sh:maxCount 1.
mshape:MedicationDispenseShape sh:property _:n3-709.
_:n3-711 rdf:first fhir:authorizingPrescription;
    rdf:rest _:n3-712.
_:n3-712 rdf:first _:n3-713.
_:n3-713 sh:zeroOrMorePath rdf:rest.
_:n3-712 rdf:rest _:n3-714.
_:n3-714 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-710 sh:path _:n3-711;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:MedicationDispenseShape sh:property _:n3-710.
_:n3-715 sh:path fhir:dosageInstruction;
    sh:maxCount 1.
mshape:MedicationDispenseShape sh:property _:n3-715.
_:n3-717 rdf:first fhir:dosageInstruction;
    rdf:rest _:n3-718.
_:n3-718 rdf:first _:n3-719.
_:n3-719 sh:zeroOrMorePath rdf:rest.
_:n3-718 rdf:rest _:n3-720.
_:n3-720 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-716 sh:path _:n3-717;
    sh:node mshape:FhirDosageShape.
mshape:MedicationDispenseShape sh:property _:n3-716.
_:n3-721 sh:path fhir:id;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirIdShape.
mshape:MedicationDispenseShape sh:property _:n3-721.
_:n3-722 sh:path fhir:medication;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirMedicineShape.
mshape:MedicationDispenseShape sh:property _:n3-722.
_:n3-723 sh:path fhir:nodeRole;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-724 rdf:first fhir:treeRoot;
    rdf:rest rdf:nil.
_:n3-723 sh:in _:n3-724.
mshape:MedicationDispenseShape sh:property _:n3-723.
_:n3-725 sh:path fhir:performer;
    sh:minCount 1;
    sh:maxCount 1.
mshape:MedicationDispenseShape sh:property _:n3-725.
_:n3-727 rdf:first fhir:performer;
    rdf:rest _:n3-728.
_:n3-728 rdf:first _:n3-729.
_:n3-729 sh:zeroOrMorePath rdf:rest.
_:n3-728 rdf:rest _:n3-730.
_:n3-730 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-726 sh:path _:n3-727;
    sh:minCount 1;
    sh:node mshape:DispensePerformerShape.
mshape:MedicationDispenseShape sh:property _:n3-726.
_:n3-731 sh:path fhir:quantity;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirQuantityShape.
mshape:MedicationDispenseShape sh:property _:n3-731.
_:n3-732 sh:path fhir:status;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:MedicationDispenseShape sh:property _:n3-732.
_:n3-734 rdf:first fhir:status;
    rdf:rest _:n3-735.
_:n3-735 rdf:first fhir:v;
    rdf:rest rdf:nil.
_:n3-733 sh:path _:n3-734.
_:n3-736 rdf:first "completed";
    rdf:rest _:n3-737.
_:n3-737 rdf:first "declined";
    rdf:rest _:n3-738.
_:n3-738 rdf:first "in-progress";
    rdf:rest rdf:nil.
_:n3-733 sh:in _:n3-736;
    sh:message "For the supply of medicine, use completed, in-progress or declined."@en.
mshape:MedicationDispenseShape sh:property _:n3-733.
_:n3-739 sh:path fhir:subject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:MedicationDispenseShape sh:property _:n3-739.
_:n3-740 sh:path fhir:whenHandedOver;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirDateTimeShape.
mshape:MedicationDispenseShape sh:property _:n3-740.
mshape:DispensePerformerShape a sh:NodeShape;
    sh:closed true.
_:n3-741 sh:path fhir:actor;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:DispensePerformerShape sh:property _:n3-741.
`,
  "medication-request": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix fhir: <http://hl7.org/fhir/>.

mshape:MedicationRequestShape a sh:NodeShape;
    sh:targetClass fhir:MedicationRequest;
    sh:closed true.
_:n3-742 sh:path rdf:type.
_:n3-743 rdf:first fhir:MedicationRequest;
    rdf:rest rdf:nil.
_:n3-742 sh:in _:n3-743.
mshape:MedicationRequestShape sh:property _:n3-742.
_:n3-744 sh:path fhir:authoredOn;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirDateTimeShape.
mshape:MedicationRequestShape sh:property _:n3-744.
_:n3-745 sh:path fhir:dosageInstruction;
    sh:minCount 1;
    sh:maxCount 1.
mshape:MedicationRequestShape sh:property _:n3-745.
_:n3-747 rdf:first fhir:dosageInstruction;
    rdf:rest _:n3-748.
_:n3-748 rdf:first _:n3-749.
_:n3-749 sh:zeroOrMorePath rdf:rest.
_:n3-748 rdf:rest _:n3-750.
_:n3-750 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-746 sh:path _:n3-747;
    sh:minCount 1;
    sh:node mshape:FhirDosageShape.
mshape:MedicationRequestShape sh:property _:n3-746.
_:n3-751 sh:path fhir:id;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirIdShape.
mshape:MedicationRequestShape sh:property _:n3-751.
_:n3-752 sh:path fhir:intent;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:MedicationRequestShape sh:property _:n3-752.
_:n3-754 rdf:first fhir:intent;
    rdf:rest _:n3-755.
_:n3-755 rdf:first fhir:v;
    rdf:rest rdf:nil.
_:n3-753 sh:path _:n3-754.
_:n3-756 rdf:first "order";
    rdf:rest _:n3-757.
_:n3-757 rdf:first "plan";
    rdf:rest _:n3-758.
_:n3-758 rdf:first "proposal";
    rdf:rest rdf:nil.
_:n3-753 sh:in _:n3-756;
    sh:message "Use order, plan or proposal for the prescription intent."@en.
mshape:MedicationRequestShape sh:property _:n3-753.
_:n3-759 sh:path fhir:medication;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirMedicineShape.
mshape:MedicationRequestShape sh:property _:n3-759.
_:n3-760 sh:path fhir:nodeRole;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-761 rdf:first fhir:treeRoot;
    rdf:rest rdf:nil.
_:n3-760 sh:in _:n3-761.
mshape:MedicationRequestShape sh:property _:n3-760.
_:n3-762 sh:path fhir:requester;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:MedicationRequestShape sh:property _:n3-762.
_:n3-763 sh:path fhir:status;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:MedicationRequestShape sh:property _:n3-763.
_:n3-765 rdf:first fhir:status;
    rdf:rest _:n3-766.
_:n3-766 rdf:first fhir:v;
    rdf:rest rdf:nil.
_:n3-764 sh:path _:n3-765.
_:n3-767 rdf:first "active";
    rdf:rest _:n3-768.
_:n3-768 rdf:first "cancelled";
    rdf:rest _:n3-769.
_:n3-769 rdf:first "completed";
    rdf:rest _:n3-770.
_:n3-770 rdf:first "draft";
    rdf:rest _:n3-771.
_:n3-771 rdf:first "ended";
    rdf:rest _:n3-772.
_:n3-772 rdf:first "entered-in-error";
    rdf:rest _:n3-773.
_:n3-773 rdf:first "on-hold";
    rdf:rest _:n3-774.
_:n3-774 rdf:first "stopped";
    rdf:rest _:n3-775.
_:n3-775 rdf:first "unknown";
    rdf:rest rdf:nil.
_:n3-764 sh:in _:n3-767;
    sh:message "For the prescription, use active, on-hold, ended, stopped, completed, cancelled, entered-in-error, draft or unknown."@en.
mshape:MedicationRequestShape sh:property _:n3-764.
_:n3-776 sh:path fhir:subject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:MedicationRequestShape sh:property _:n3-776.
`,
  "medication-statement": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix fhir: <http://hl7.org/fhir/>.

mshape:MedicationStatementShape a sh:NodeShape;
    sh:targetClass fhir:MedicationStatement;
    sh:closed true.
_:n3-777 sh:path rdf:type.
_:n3-778 rdf:first fhir:MedicationStatement;
    rdf:rest rdf:nil.
_:n3-777 sh:in _:n3-778.
mshape:MedicationStatementShape sh:property _:n3-777.
_:n3-779 sh:path fhir:adherence;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:MedicationAdherenceShape.
mshape:MedicationStatementShape sh:property _:n3-779.
_:n3-780 sh:path fhir:dateAsserted;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirDateTimeShape.
mshape:MedicationStatementShape sh:property _:n3-780.
_:n3-781 sh:path fhir:dosage;
    sh:minCount 1;
    sh:maxCount 1.
mshape:MedicationStatementShape sh:property _:n3-781.
_:n3-783 rdf:first fhir:dosage;
    rdf:rest _:n3-784.
_:n3-784 rdf:first _:n3-785.
_:n3-785 sh:zeroOrMorePath rdf:rest.
_:n3-784 rdf:rest _:n3-786.
_:n3-786 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-782 sh:path _:n3-783;
    sh:minCount 1;
    sh:node mshape:FhirDosageShape.
mshape:MedicationStatementShape sh:property _:n3-782.
_:n3-787 sh:path fhir:id;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirIdShape.
mshape:MedicationStatementShape sh:property _:n3-787.
_:n3-788 sh:path fhir:medication;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirMedicineShape.
mshape:MedicationStatementShape sh:property _:n3-788.
_:n3-789 sh:path fhir:nodeRole;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-790 rdf:first fhir:treeRoot;
    rdf:rest rdf:nil.
_:n3-789 sh:in _:n3-790.
mshape:MedicationStatementShape sh:property _:n3-789.
_:n3-791 sh:path fhir:status;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:MedicationStatementShape sh:property _:n3-791.
_:n3-793 rdf:first fhir:status;
    rdf:rest _:n3-794.
_:n3-794 rdf:first fhir:v;
    rdf:rest rdf:nil.
_:n3-792 sh:path _:n3-793.
_:n3-795 rdf:first "draft";
    rdf:rest _:n3-796.
_:n3-796 rdf:first "entered-in-error";
    rdf:rest _:n3-797.
_:n3-797 rdf:first "recorded";
    rdf:rest rdf:nil.
_:n3-792 sh:in _:n3-795;
    sh:message "For the medicine statement, use recorded, entered-in-error or draft."@en.
mshape:MedicationStatementShape sh:property _:n3-792.
_:n3-798 sh:path fhir:subject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:MedicationStatementShape sh:property _:n3-798.
mshape:MedicationAdherenceShape a sh:NodeShape;
    sh:closed true.
_:n3-799 sh:path fhir:code;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:MedicationAdherenceStatusShape.
mshape:MedicationAdherenceShape sh:property _:n3-799.
_:n3-800 sh:path fhir:reason;
    sh:maxCount 1;
    sh:node mshape:FhirCodeableConceptShape.
mshape:MedicationAdherenceShape sh:property _:n3-800.
mshape:MedicationAdherenceStatusShape a sh:NodeShape;
    sh:node mshape:FhirCodeableConceptShape.
_:n3-801 sh:path fhir:coding;
    sh:minCount 1;
    sh:maxCount 1.
mshape:MedicationAdherenceStatusShape sh:property _:n3-801.
_:n3-803 rdf:first fhir:coding;
    rdf:rest _:n3-804.
_:n3-804 rdf:first _:n3-805.
_:n3-805 sh:zeroOrMorePath rdf:rest.
_:n3-804 rdf:rest _:n3-806.
_:n3-806 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-802 sh:path _:n3-803;
    sh:minCount 1;
    sh:node mshape:MedicationAdherenceCodingShape.
mshape:MedicationAdherenceStatusShape sh:property _:n3-802.
mshape:MedicationAdherenceCodingShape a sh:NodeShape;
    sh:node mshape:FhirCodingShape.
_:n3-808 rdf:first fhir:code;
    rdf:rest _:n3-809.
_:n3-809 rdf:first fhir:v;
    rdf:rest rdf:nil.
_:n3-807 sh:path _:n3-808.
_:n3-810 rdf:first "stopped-as-directed";
    rdf:rest _:n3-811.
_:n3-811 rdf:first "taking-as-directed";
    rdf:rest rdf:nil.
_:n3-807 sh:in _:n3-810;
    sh:message "Use taking-as-directed or stopped-as-directed for adherence."@en.
mshape:MedicationAdherenceCodingShape sh:property _:n3-807.
`,
  "motor-incident-report": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.

mshape:MotorIncidentReportShape a sh:NodeShape;
    sh:targetClass mort:MotorIncidentReport;
    sh:closed true.
_:n3-812 sh:path rdf:type;
    sh:hasValue mort:MotorIncidentReport.
mshape:MotorIncidentReportShape sh:property _:n3-812.
_:n3-813 sh:path dcterms:created;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:MotorIncidentReportShape sh:property _:n3-813.
_:n3-814 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:MotorIncidentReportShape sh:property _:n3-814.
_:n3-815 sh:path schema:description;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:MotorIncidentReportShape sh:property _:n3-815.
_:n3-816 sh:path schema:identifier;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:MotorIncidentReportShape sh:property _:n3-816.
_:n3-817 sh:path schema:image;
    sh:minCount 1;
    sh:nodeKind sh:IRI.
mshape:MotorIncidentReportShape sh:property _:n3-817.
_:n3-818 sh:path schema:location;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:MotorIncidentReportShape sh:property _:n3-818.
_:n3-819 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:MotorIncidentReportShape sh:property _:n3-819.
_:n3-820 sh:path mort:occurredAt;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:MotorIncidentReportShape sh:property _:n3-820.
_:n3-821 sh:path mort:occurredAt;
    sh:lessThanOrEquals dcterms:created;
    sh:message "an incident can only be reported once it has happened"@en.
mshape:MotorIncidentReportShape sh:property _:n3-821.
_:n3-822 sh:path mort:otherParty;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:MotorIncidentReportShape sh:property _:n3-822.
_:n3-823 sh:path mort:vehicle;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:VehicleShape.
mshape:MotorIncidentReportShape sh:property _:n3-823.
`,
  "motor-policy-credential": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix cred: <https://www.w3.org/2018/credentials#>.
@prefix sec: <https://w3id.org/security#>.

mshape:MotorPolicyCredentialShape a sh:NodeShape;
    sh:targetClass mort:MotorPolicyCredential;
    sh:closed true.
_:n3-824 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:MotorPolicyCredentialShape sh:ignoredProperties _:n3-824.
_:n3-825 sh:path rdf:type;
    sh:hasValue mort:MotorPolicyCredential.
mshape:MotorPolicyCredentialShape sh:property _:n3-825.
_:n3-826 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:MotorPolicyCredentialShape sh:property _:n3-826.
_:n3-827 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:MotorPolicyCredentialShape sh:property _:n3-827.
_:n3-828 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:MotorPolicyCredentialShape sh:property _:n3-828.
_:n3-829 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:MotorPolicySubjectShape.
mshape:MotorPolicyCredentialShape sh:property _:n3-829.
_:n3-830 sh:path cred:evidence;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI.
mshape:MotorPolicyCredentialShape sh:property _:n3-830.
_:n3-831 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:MotorPolicyCredentialShape sh:property _:n3-831.
_:n3-832 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:MotorPolicyCredentialShape sh:property _:n3-832.
_:n3-833 sh:path cred:validFrom;
    sh:lessThan cred:validUntil;
    sh:message "valid until must be after valid from"@en.
mshape:MotorPolicyCredentialShape sh:property _:n3-833.
_:n3-834 sh:path cred:validUntil;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:MotorPolicyCredentialShape sh:property _:n3-834.
mshape:MotorPolicySubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-835 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:MotorPolicySubjectShape sh:ignoredProperties _:n3-835.
_:n3-836 sh:path schema:identifier;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:MotorPolicySubjectShape sh:property _:n3-836.
_:n3-837 sh:path schema:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:MotorPolicySubjectShape sh:property _:n3-837.
_:n3-838 sh:path schema:validFrom;
    sh:lessThan schema:validThrough;
    sh:message "valid through must be after valid from"@en.
mshape:MotorPolicySubjectShape sh:property _:n3-838.
_:n3-839 sh:path schema:validThrough;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:MotorPolicySubjectShape sh:property _:n3-839.
_:n3-840 sh:path mort:coverage;
    sh:minCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:MotorPolicySubjectShape sh:property _:n3-840.
_:n3-841 sh:path mort:deductible;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:MotorPolicySubjectShape sh:property _:n3-841.
_:n3-842 sh:path mort:vehicle;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:VehicleShape.
mshape:MotorPolicySubjectShape sh:property _:n3-842.
`,
  "odrl-policy": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.
@prefix odrl: <http://www.w3.org/ns/odrl/2/>.

mshape:OdrlPolicyShape a sh:NodeShape;
    sh:targetClass odrl:Agreement;
    sh:closed true.
_:n3-843 sh:path rdf:type;
    sh:hasValue odrl:Agreement.
mshape:OdrlPolicyShape sh:property _:n3-843.
_:n3-844 sh:path dcterms:description;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:OdrlPolicyShape sh:property _:n3-844.
_:n3-845 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:OdrlPolicyShape sh:property _:n3-845.
_:n3-846 sh:path dcterms:source;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:OdrlPolicyShape sh:property _:n3-846.
_:n3-847 sh:path odrl:assignee;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:OdrlPolicyShape sh:property _:n3-847.
_:n3-848 sh:path odrl:assigner;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:OdrlPolicyShape sh:property _:n3-848.
_:n3-849 sh:path odrl:permission;
    sh:minCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PermissionShape.
mshape:OdrlPolicyShape sh:property _:n3-849.
_:n3-850 sh:path schema:identifier;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:OdrlPolicyShape sh:property _:n3-850.
_:n3-851 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:OdrlPolicyShape sh:property _:n3-851.
`,
  "other-party-details": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.

mshape:OtherPartyDetailsShape a sh:NodeShape;
    sh:targetClass mort:OtherPartyDetails;
    sh:closed true.
_:n3-852 sh:path rdf:type;
    sh:hasValue mort:OtherPartyDetails.
mshape:OtherPartyDetailsShape sh:property _:n3-852.
_:n3-853 sh:path dcterms:created;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:OtherPartyDetailsShape sh:property _:n3-853.
_:n3-854 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:OtherPartyDetailsShape sh:property _:n3-854.
_:n3-855 sh:path schema:identifier;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:OtherPartyDetailsShape sh:property _:n3-855.
_:n3-856 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:OtherPartyDetailsShape sh:property _:n3-856.
_:n3-857 sh:path schema:telephone;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^(\\\\([0-9]{3}\\\\) 555-01[0-9]{2})$".
mshape:OtherPartyDetailsShape sh:property _:n3-857.
_:n3-858 sh:path mort:insurerName;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:OtherPartyDetailsShape sh:property _:n3-858.
_:n3-859 sh:path mort:vehicle;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:VehicleShape.
mshape:OtherPartyDetailsShape sh:property _:n3-859.
`,
  "payment-mandate": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.

mshape:PaymentMandateShape a sh:NodeShape;
    sh:targetClass mort:PaymentMandate;
    sh:closed true.
_:n3-860 sh:path rdf:type;
    sh:hasValue mort:PaymentMandate.
mshape:PaymentMandateShape sh:property _:n3-860.
_:n3-861 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:PaymentMandateShape sh:property _:n3-861.
_:n3-862 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:PaymentMandateShape sh:property _:n3-862.
_:n3-863 sh:path schema:amount;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:PaymentMandateShape sh:property _:n3-863.
_:n3-864 sh:path schema:provider;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:OrganizationShape.
mshape:PaymentMandateShape sh:property _:n3-864.
_:n3-865 sh:path mort:accountLast4;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^([0-9]{4})$".
mshape:PaymentMandateShape sh:property _:n3-865.
_:n3-866 sh:path mort:debitDayOfMonth;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 1;
    sh:maxInclusive 28.
mshape:PaymentMandateShape sh:property _:n3-866.
_:n3-867 sh:path mort:loanNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:PaymentMandateShape sh:property _:n3-867.
_:n3-868 sh:path mort:payee;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:PaymentMandateShape sh:property _:n3-868.
`,
  "payout-instruction": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.

mshape:PayoutInstructionShape a sh:NodeShape;
    sh:targetClass mort:PayoutInstruction;
    sh:closed true.
_:n3-869 sh:path rdf:type;
    sh:hasValue mort:PayoutInstruction.
mshape:PayoutInstructionShape sh:property _:n3-869.
_:n3-870 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:PayoutInstructionShape sh:property _:n3-870.
_:n3-871 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:PayoutInstructionShape sh:property _:n3-871.
_:n3-872 sh:path schema:amount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:PayoutInstructionShape sh:property _:n3-872.
_:n3-873 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:PayoutInstructionShape sh:property _:n3-873.
_:n3-874 sh:path schema:provider;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:OrganizationShape.
mshape:PayoutInstructionShape sh:property _:n3-874.
_:n3-875 sh:path mort:accountLast4;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^([0-9]{4})$";
    sh:message "accountLast4 must be exactly four digits; the full card number never enters the pod"@en.
mshape:PayoutInstructionShape sh:property _:n3-875.
_:n3-876 sh:path mort:loanNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:PayoutInstructionShape sh:property _:n3-876.
_:n3-877 sh:path mort:paymentRail;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-878 rdf:first mort:PaymentRail-PushToCard;
    rdf:rest rdf:nil.
_:n3-877 sh:in _:n3-878.
mshape:PayoutInstructionShape sh:property _:n3-877.
`,
  "provenance-record": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix fhir: <http://hl7.org/fhir/>.

mshape:ProvenanceRecordShape a sh:NodeShape;
    sh:targetClass fhir:Provenance;
    sh:closed true.
_:n3-879 sh:path rdf:type.
_:n3-880 rdf:first fhir:Provenance;
    rdf:rest rdf:nil.
_:n3-879 sh:in _:n3-880.
mshape:ProvenanceRecordShape sh:property _:n3-879.
_:n3-881 sh:path fhir:activity;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:ProvenanceActivityShape.
mshape:ProvenanceRecordShape sh:property _:n3-881.
_:n3-882 sh:path fhir:agent;
    sh:minCount 1;
    sh:maxCount 1.
mshape:ProvenanceRecordShape sh:property _:n3-882.
_:n3-884 rdf:first fhir:agent;
    rdf:rest _:n3-885.
_:n3-885 rdf:first _:n3-886.
_:n3-886 sh:zeroOrMorePath rdf:rest.
_:n3-885 rdf:rest _:n3-887.
_:n3-887 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-883 sh:path _:n3-884;
    sh:minCount 1;
    sh:node mshape:ProvenanceAgentShape.
mshape:ProvenanceRecordShape sh:property _:n3-883.
_:n3-888 sh:path fhir:id;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirIdShape.
mshape:ProvenanceRecordShape sh:property _:n3-888.
_:n3-889 sh:path fhir:nodeRole;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-890 rdf:first fhir:treeRoot;
    rdf:rest rdf:nil.
_:n3-889 sh:in _:n3-890.
mshape:ProvenanceRecordShape sh:property _:n3-889.
_:n3-891 sh:path fhir:patient;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:ProvenanceRecordShape sh:property _:n3-891.
_:n3-892 sh:path fhir:recorded;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirDateTimeShape.
mshape:ProvenanceRecordShape sh:property _:n3-892.
_:n3-893 sh:path fhir:target;
    sh:minCount 1;
    sh:maxCount 1.
mshape:ProvenanceRecordShape sh:property _:n3-893.
_:n3-895 rdf:first fhir:target;
    rdf:rest _:n3-896.
_:n3-896 rdf:first _:n3-897.
_:n3-897 sh:zeroOrMorePath rdf:rest.
_:n3-896 rdf:rest _:n3-898.
_:n3-898 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-894 sh:path _:n3-895;
    sh:minCount 1;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:ProvenanceRecordShape sh:property _:n3-894.
_:n3-899 sh:path fhir:why;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:ProvenanceRecordShape sh:property _:n3-899.
mshape:ProvenanceAgentShape a sh:NodeShape;
    sh:closed true.
_:n3-900 sh:path fhir:onBehalfOf;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:ProvenanceAgentShape sh:property _:n3-900.
_:n3-901 sh:path fhir:type;
    sh:maxCount 1;
    sh:node mshape:FhirCodeableConceptShape.
mshape:ProvenanceAgentShape sh:property _:n3-901.
_:n3-902 sh:path fhir:who;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirReferenceShape.
mshape:ProvenanceAgentShape sh:property _:n3-902.
mshape:ProvenanceActivityShape a sh:NodeShape;
    sh:node mshape:FhirCodeableConceptShape.
_:n3-903 sh:path fhir:coding;
    sh:minCount 1;
    sh:maxCount 1.
mshape:ProvenanceActivityShape sh:property _:n3-903.
_:n3-905 rdf:first fhir:coding;
    rdf:rest _:n3-906.
_:n3-906 rdf:first _:n3-907.
_:n3-907 sh:zeroOrMorePath rdf:rest.
_:n3-906 rdf:rest _:n3-908.
_:n3-908 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-904 sh:path _:n3-905;
    sh:minCount 1;
    sh:node mshape:ProvenanceActivityCodingShape.
mshape:ProvenanceActivityShape sh:property _:n3-904.
mshape:ProvenanceActivityCodingShape a sh:NodeShape;
    sh:node mshape:FhirCodingShape.
_:n3-910 rdf:first fhir:code;
    rdf:rest _:n3-911.
_:n3-911 rdf:first fhir:v;
    rdf:rest rdf:nil.
_:n3-909 sh:path _:n3-910.
_:n3-912 rdf:first "CREATE";
    rdf:rest _:n3-913.
_:n3-913 rdf:first "UPDATE";
    rdf:rest rdf:nil.
_:n3-909 sh:in _:n3-912;
    sh:message "Use CREATE or UPDATE for the activity."@en.
mshape:ProvenanceActivityCodingShape sh:property _:n3-909.
`,
  "purchase-agreement": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.

mshape:PurchaseAgreementShape a sh:NodeShape;
    sh:targetClass mort:PurchaseAgreement;
    sh:closed true.
_:n3-914 sh:path rdf:type;
    sh:hasValue mort:PurchaseAgreement.
mshape:PurchaseAgreementShape sh:property _:n3-914.
_:n3-915 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:PurchaseAgreementShape sh:property _:n3-915.
_:n3-916 sh:path schema:buyer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:PurchaseAgreementShape sh:property _:n3-916.
_:n3-917 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:PurchaseAgreementShape sh:property _:n3-917.
_:n3-918 sh:path schema:seller;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:NamedPartyShape.
mshape:PurchaseAgreementShape sh:property _:n3-918.
_:n3-919 sh:path mort:closingDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:PurchaseAgreementShape sh:property _:n3-919.
_:n3-920 sh:path mort:earnestMoneyDeposit;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:PurchaseAgreementShape sh:property _:n3-920.
_:n3-921 sh:path mort:purchasePrice;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:PurchaseAgreementShape sh:property _:n3-921.
_:n3-922 sh:path mort:subjectProperty;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PropertyShape.
mshape:PurchaseAgreementShape sh:property _:n3-922.
`,
  "recorded-instrument": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.

mshape:RecordedInstrumentShape a sh:NodeShape;
    sh:targetClass mort:RecordedInstrument;
    sh:closed true.
_:n3-923 sh:path rdf:type;
    sh:hasValue mort:RecordedInstrument.
mshape:RecordedInstrumentShape sh:property _:n3-923.
_:n3-924 sh:path dcterms:creator;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:RecordedInstrumentShape sh:property _:n3-924.
_:n3-925 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:RecordedInstrumentShape sh:property _:n3-925.
_:n3-926 sh:path mort:grantee;
    sh:minCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:RecordedInstrumentShape sh:property _:n3-926.
_:n3-927 sh:path mort:grantor;
    sh:minCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:RecordedInstrumentShape sh:property _:n3-927.
_:n3-928 sh:path mort:parcelNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:RecordedInstrumentShape sh:property _:n3-928.
_:n3-929 sh:path mort:recordedAt;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:RecordedInstrumentShape sh:property _:n3-929.
_:n3-930 sh:path mort:recordingReference;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:RecordedInstrumentShape sh:property _:n3-930.
`,
  "recording-receipt": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.

mshape:RecordingReceiptShape a sh:NodeShape;
    sh:targetClass mort:RecordingReceipt;
    sh:closed true.
_:n3-931 sh:path rdf:type;
    sh:hasValue mort:RecordingReceipt.
mshape:RecordingReceiptShape sh:property _:n3-931.
_:n3-932 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:RecordingReceiptShape sh:property _:n3-932.
_:n3-933 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:RecordingReceiptShape sh:property _:n3-933.
_:n3-934 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:RecordingReceiptShape sh:property _:n3-934.
_:n3-935 sh:path mort:recordedInstrument;
    sh:minCount 1;
    sh:nodeKind sh:IRI.
mshape:RecordingReceiptShape sh:property _:n3-935.
_:n3-936 sh:path mort:recordingReference;
    sh:minCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:RecordingReceiptShape sh:property _:n3-936.
_:n3-937 sh:path mort:subjectProperty;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PropertyShape.
mshape:RecordingReceiptShape sh:property _:n3-937.
`,
  "repair-estimate": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.

mshape:RepairEstimateShape a sh:NodeShape;
    sh:targetClass mort:RepairEstimate;
    sh:closed true.
_:n3-938 sh:path rdf:type;
    sh:hasValue mort:RepairEstimate.
mshape:RepairEstimateShape sh:property _:n3-938.
_:n3-939 sh:path dcterms:created;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:RepairEstimateShape sh:property _:n3-939.
_:n3-940 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:RepairEstimateShape sh:property _:n3-940.
_:n3-941 sh:path schema:about;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:RepairEstimateShape sh:property _:n3-941.
_:n3-942 sh:path schema:identifier;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:RepairEstimateShape sh:property _:n3-942.
_:n3-943 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:RepairEstimateShape sh:property _:n3-943.
_:n3-944 sh:path mort:lineItem;
    sh:minCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:LineItemShape.
mshape:RepairEstimateShape sh:property _:n3-944.
_:n3-945 sh:path mort:totalAmount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:RepairEstimateShape sh:property _:n3-945.
`,
  "repair-invoice": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.

mshape:RepairInvoiceShape a sh:NodeShape;
    sh:targetClass schema:Invoice;
    sh:closed true.
_:n3-946 sh:path rdf:type;
    sh:hasValue schema:Invoice.
mshape:RepairInvoiceShape sh:property _:n3-946.
_:n3-947 sh:path dcterms:created;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:RepairInvoiceShape sh:property _:n3-947.
_:n3-948 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:RepairInvoiceShape sh:property _:n3-948.
_:n3-949 sh:path schema:identifier;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:RepairInvoiceShape sh:property _:n3-949.
_:n3-950 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:RepairInvoiceShape sh:property _:n3-950.
_:n3-951 sh:path schema:referencesOrder;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:RepairInvoiceShape sh:property _:n3-951.
_:n3-952 sh:path schema:totalPaymentDue;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:RepairInvoiceShape sh:property _:n3-952.
_:n3-953 sh:path mort:lineItem;
    sh:minCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:LineItemShape.
mshape:RepairInvoiceShape sh:property _:n3-953.
`,
  "repayment-history-credential": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix cred: <https://www.w3.org/2018/credentials#>.
@prefix sec: <https://w3id.org/security#>.
@prefix fibo-loan-ln-ln: <https://spec.edmcouncil.org/fibo/ontology/LOAN/LoansGeneral/Loans/>.

mshape:RepaymentHistoryCredentialShape a sh:NodeShape;
    sh:targetClass mort:RepaymentHistoryCredential;
    sh:closed true.
_:n3-954 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:RepaymentHistoryCredentialShape sh:ignoredProperties _:n3-954.
_:n3-955 sh:path rdf:type;
    sh:hasValue mort:RepaymentHistoryCredential.
mshape:RepaymentHistoryCredentialShape sh:property _:n3-955.
_:n3-956 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:RepaymentHistoryCredentialShape sh:property _:n3-956.
_:n3-957 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:RepaymentHistoryCredentialShape sh:property _:n3-957.
_:n3-958 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:RepaymentHistoryCredentialShape sh:property _:n3-958.
_:n3-959 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:RepaymentHistorySubjectShape.
mshape:RepaymentHistoryCredentialShape sh:property _:n3-959.
_:n3-960 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:RepaymentHistoryCredentialShape sh:property _:n3-960.
_:n3-961 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:RepaymentHistoryCredentialShape sh:property _:n3-961.
_:n3-962 sh:path cred:validFrom;
    sh:lessThan cred:validUntil;
    sh:message "valid until must be after valid from"@en.
mshape:RepaymentHistoryCredentialShape sh:property _:n3-962.
_:n3-963 sh:path cred:validUntil;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:RepaymentHistoryCredentialShape sh:property _:n3-963.
mshape:RepaymentHistorySubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-964 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:RepaymentHistorySubjectShape sh:ignoredProperties _:n3-964.
_:n3-965 sh:path fibo-loan-ln-ln:hasPaymentHistory;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PaymentHistoryShape.
mshape:RepaymentHistorySubjectShape sh:property _:n3-965.
mshape:PaymentHistoryShape a sh:NodeShape;
    sh:closed true.
_:n3-966 sh:path rdf:type;
    sh:hasValue fibo-loan-ln-ln:PaymentHistory.
mshape:PaymentHistoryShape sh:property _:n3-966.
_:n3-967 sh:path schema:endDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:PaymentHistoryShape sh:property _:n3-967.
_:n3-968 sh:path schema:startDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:PaymentHistoryShape sh:property _:n3-968.
_:n3-969 sh:path schema:startDate;
    sh:lessThan schema:endDate;
    sh:message "the reporting period must end after it starts"@en.
mshape:PaymentHistoryShape sh:property _:n3-969.
_:n3-970 sh:path mort:latePaymentCount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 0;
    sh:maxInclusive 999.
mshape:PaymentHistoryShape sh:property _:n3-970.
_:n3-971 sh:path mort:loanNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:PaymentHistoryShape sh:property _:n3-971.
_:n3-972 sh:path mort:onTimePaymentCount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 0;
    sh:maxInclusive 999.
mshape:PaymentHistoryShape sh:property _:n3-972.
_:n3-973 sh:path mort:scheduledPaymentCount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 1;
    sh:maxInclusive 999.
mshape:PaymentHistoryShape sh:property _:n3-973.
_:n3-974 sh:path mort:servicedLoan;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:PaymentHistoryShape sh:property _:n3-974.
`,
  "score-notice": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.
@prefix fibo-fbc-dae-dbt: <https://spec.edmcouncil.org/fibo/ontology/FBC/DebtAndEquities/Debt/>.

mshape:CreditScoreNoticeShape a sh:NodeShape;
    sh:targetClass mort:CreditScoreNotice;
    sh:closed true.
_:n3-975 sh:path rdf:type;
    sh:hasValue mort:CreditScoreNotice.
mshape:CreditScoreNoticeShape sh:property _:n3-975.
_:n3-976 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:CreditScoreNoticeShape sh:property _:n3-976.
_:n3-977 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:CreditScoreNoticeShape sh:property _:n3-977.
_:n3-978 sh:path schema:description;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:CreditScoreNoticeShape sh:property _:n3-978.
_:n3-979 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:CreditScoreNoticeShape sh:property _:n3-979.
_:n3-980 sh:path mort:loanNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:CreditScoreNoticeShape sh:property _:n3-980.
_:n3-981 sh:path mort:scoreDisclosure;
    sh:minCount 1;
    sh:maxCount 3;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:ScoreDisclosureShape.
mshape:CreditScoreNoticeShape sh:property _:n3-981.
_:n3-982 sh:path fibo-fbc-dae-dbt:hasBorrower;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:CreditScoreNoticeShape sh:property _:n3-982.
`,
  "service-order": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.

mshape:ServiceOrderShape a sh:NodeShape;
    sh:targetClass schema:Order;
    sh:closed true.
_:n3-983 sh:path rdf:type;
    sh:hasValue schema:Order.
mshape:ServiceOrderShape sh:property _:n3-983.
_:n3-984 sh:path dcterms:type;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-985 rdf:first mort:ServiceKind-Appraisal;
    rdf:rest _:n3-986.
_:n3-986 rdf:first mort:ServiceKind-CreditReport;
    rdf:rest _:n3-987.
_:n3-987 rdf:first mort:ServiceKind-FloodDetermination;
    rdf:rest _:n3-988.
_:n3-988 rdf:first mort:ServiceKind-TaxTranscripts;
    rdf:rest _:n3-989.
_:n3-989 rdf:first mort:ServiceKind-Title;
    rdf:rest rdf:nil.
_:n3-984 sh:in _:n3-985.
mshape:ServiceOrderShape sh:property _:n3-984.
_:n3-990 sh:path schema:customer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:ServiceOrderShape sh:property _:n3-990.
_:n3-991 sh:path schema:description;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:ServiceOrderShape sh:property _:n3-991.
_:n3-992 sh:path schema:orderDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:ServiceOrderShape sh:property _:n3-992.
_:n3-993 sh:path schema:orderNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:ServiceOrderShape sh:property _:n3-993.
_:n3-994 sh:path schema:orderStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-995 rdf:first schema:OrderDelivered;
    rdf:rest _:n3-996.
_:n3-996 rdf:first schema:OrderProcessing;
    rdf:rest rdf:nil.
_:n3-994 sh:in _:n3-995.
mshape:ServiceOrderShape sh:property _:n3-994.
_:n3-997 sh:path schema:seller;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:ServiceOrderShape sh:property _:n3-997.
_:n3-998 sh:path mort:authorisedBy;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:ServiceOrderShape sh:property _:n3-998.
_:n3-999 sh:path mort:loanNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:ServiceOrderShape sh:property _:n3-999.
`,
  "servicing-notice": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.
@prefix fibo-fbc-dae-dbt: <https://spec.edmcouncil.org/fibo/ontology/FBC/DebtAndEquities/Debt/>.

mshape:LoanTransferNoticeShape a sh:NodeShape;
    sh:targetClass mort:LoanTransferNotice;
    sh:closed true.
_:n3-1000 sh:path rdf:type;
    sh:hasValue mort:LoanTransferNotice.
mshape:LoanTransferNoticeShape sh:property _:n3-1000.
_:n3-1001 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:LoanTransferNoticeShape sh:property _:n3-1001.
_:n3-1002 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:LoanTransferNoticeShape sh:property _:n3-1002.
_:n3-1003 sh:path dcterms:type;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-1004 rdf:first mort:NoticeKind-OwnershipTransfer;
    rdf:rest _:n3-1005.
_:n3-1005 rdf:first mort:NoticeKind-ServicingTransferFromTransferee;
    rdf:rest _:n3-1006.
_:n3-1006 rdf:first mort:NoticeKind-ServicingTransferFromTransferor;
    rdf:rest rdf:nil.
_:n3-1003 sh:in _:n3-1004;
    sh:message "dcterms:type must be a concept from mort:NoticeKindScheme"@en.
mshape:LoanTransferNoticeShape sh:property _:n3-1003.
_:n3-1007 sh:path schema:description;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:LoanTransferNoticeShape sh:property _:n3-1007.
_:n3-1008 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:LoanTransferNoticeShape sh:property _:n3-1008.
_:n3-1009 sh:path schema:telephone;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:LoanTransferNoticeShape sh:property _:n3-1009.
_:n3-1010 sh:path mort:loanNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:LoanTransferNoticeShape sh:property _:n3-1010.
_:n3-1011 sh:path mort:paymentProtectionEnds;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:LoanTransferNoticeShape sh:property _:n3-1011.
_:n3-1012 sh:path mort:transferEffectiveDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:LoanTransferNoticeShape sh:property _:n3-1012.
_:n3-1013 sh:path mort:transferee;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:OrganizationShape.
mshape:LoanTransferNoticeShape sh:property _:n3-1013.
_:n3-1014 sh:path mort:transferor;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:OrganizationShape.
mshape:LoanTransferNoticeShape sh:property _:n3-1014.
_:n3-1015 sh:path fibo-fbc-dae-dbt:hasBorrower;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:LoanTransferNoticeShape sh:property _:n3-1015.
`,
  "settlement-statement": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.
@prefix fibo-fbc-dae-dbt: <https://spec.edmcouncil.org/fibo/ontology/FBC/DebtAndEquities/Debt/>.
@prefix fibo-loan-ln-ln: <https://spec.edmcouncil.org/fibo/ontology/LOAN/LoansGeneral/Loans/>.

mshape:SettlementStatementShape a sh:NodeShape;
    sh:targetClass mort:SettlementStatement;
    sh:closed true.
_:n3-1016 sh:path rdf:type;
    sh:hasValue mort:SettlementStatement.
mshape:SettlementStatementShape sh:property _:n3-1016.
_:n3-1017 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:SettlementStatementShape sh:property _:n3-1017.
_:n3-1018 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:SettlementStatementShape sh:property _:n3-1018.
_:n3-1019 sh:path schema:identifier;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:SettlementStatementShape sh:property _:n3-1019.
_:n3-1020 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:SettlementStatementShape sh:property _:n3-1020.
_:n3-1021 sh:path mort:cashToClose;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:SettlementStatementShape sh:property _:n3-1021.
_:n3-1022 sh:path mort:closingDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:SettlementStatementShape sh:property _:n3-1022.
_:n3-1023 sh:path mort:disbursementDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:SettlementStatementShape sh:property _:n3-1023.
_:n3-1024 sh:path mort:lineItem;
    sh:minCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:LineItemShape.
mshape:SettlementStatementShape sh:property _:n3-1024.
_:n3-1025 sh:path mort:loanNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:SettlementStatementShape sh:property _:n3-1025.
_:n3-1026 sh:path mort:purchasePrice;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:SettlementStatementShape sh:property _:n3-1026.
_:n3-1027 sh:path mort:subjectProperty;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PropertyShape.
mshape:SettlementStatementShape sh:property _:n3-1027.
_:n3-1028 sh:path fibo-fbc-dae-dbt:hasBorrower;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:SettlementStatementShape sh:property _:n3-1028.
_:n3-1029 sh:path fibo-loan-ln-ln:hasPrincipalAmount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:SettlementStatementShape sh:property _:n3-1029.
`,
  "small-business-loan": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.
@prefix cred: <https://www.w3.org/2018/credentials#>.
@prefix sec: <https://w3id.org/security#>.
@prefix fibo-fbc-dae-dbt: <https://spec.edmcouncil.org/fibo/ontology/FBC/DebtAndEquities/Debt/>.
@prefix fibo-loan-ln-ln: <https://spec.edmcouncil.org/fibo/ontology/LOAN/LoansGeneral/Loans/>.

mshape:TaxComplianceCredentialShape a sh:NodeShape;
    sh:targetClass mort:TaxComplianceCredential;
    sh:closed true.
_:n3-1030 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:TaxComplianceCredentialShape sh:ignoredProperties _:n3-1030.
_:n3-1031 sh:path rdf:type;
    sh:hasValue mort:TaxComplianceCredential.
mshape:TaxComplianceCredentialShape sh:property _:n3-1031.
_:n3-1032 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:TaxComplianceCredentialShape sh:property _:n3-1032.
_:n3-1033 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:TaxComplianceCredentialShape sh:property _:n3-1033.
_:n3-1034 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:TaxComplianceCredentialShape sh:property _:n3-1034.
_:n3-1035 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:TaxComplianceSubjectShape.
mshape:TaxComplianceCredentialShape sh:property _:n3-1035.
_:n3-1036 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:TaxComplianceCredentialShape sh:property _:n3-1036.
_:n3-1037 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:TaxComplianceCredentialShape sh:property _:n3-1037.
_:n3-1038 sh:path cred:validFrom;
    sh:lessThan cred:validUntil;
    sh:message "valid until must be after valid from"@en.
mshape:TaxComplianceCredentialShape sh:property _:n3-1038.
_:n3-1039 sh:path cred:validUntil;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:TaxComplianceCredentialShape sh:property _:n3-1039.
mshape:TaxComplianceSubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-1040 sh:path rdf:type;
    sh:hasValue schema:Organization.
mshape:TaxComplianceSubjectShape sh:property _:n3-1040.
_:n3-1041 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:TaxComplianceSubjectShape sh:property _:n3-1041.
_:n3-1042 sh:path mort:annualTurnoverBand;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-1043 rdf:first mort:TurnoverBand-1MTo5M;
    rdf:rest _:n3-1044.
_:n3-1044 rdf:first mort:TurnoverBand-500kTo1M;
    rdf:rest _:n3-1045.
_:n3-1045 rdf:first mort:TurnoverBand-Over5M;
    rdf:rest _:n3-1046.
_:n3-1046 rdf:first mort:TurnoverBand-Under500k;
    rdf:rest rdf:nil.
_:n3-1042 sh:in _:n3-1043.
mshape:TaxComplianceSubjectShape sh:property _:n3-1042.
_:n3-1047 sh:path mort:filingsCurrentThrough;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:TaxComplianceSubjectShape sh:property _:n3-1047.
_:n3-1048 sh:path mort:taxComplianceStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-1049 rdf:first mort:TaxComplianceStatus-Compliant;
    rdf:rest _:n3-1050.
_:n3-1050 rdf:first mort:TaxComplianceStatus-NotCompliant;
    rdf:rest rdf:nil.
_:n3-1048 sh:in _:n3-1049.
mshape:TaxComplianceSubjectShape sh:property _:n3-1048.
_:n3-1051 sh:path mort:taxIdLast4;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^([0-9]{4})$".
mshape:TaxComplianceSubjectShape sh:property _:n3-1051.
mshape:CashFlowRecordShape a sh:NodeShape;
    sh:targetClass mort:CashFlowRecord;
    sh:closed true.
_:n3-1052 sh:path rdf:type;
    sh:hasValue mort:CashFlowRecord.
mshape:CashFlowRecordShape sh:property _:n3-1052.
_:n3-1053 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:message "the bank's WebID"@en.
mshape:CashFlowRecordShape sh:property _:n3-1053.
_:n3-1054 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:CashFlowRecordShape sh:property _:n3-1054.
_:n3-1055 sh:path dcterms:subject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:message "the account holder's WebID"@en.
mshape:CashFlowRecordShape sh:property _:n3-1055.
_:n3-1056 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:CashFlowRecordShape sh:property _:n3-1056.
_:n3-1057 sh:path mort:accountLast4;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^([0-9]{4})$".
mshape:CashFlowRecordShape sh:property _:n3-1057.
_:n3-1058 sh:path mort:monthlyCashFlow;
    sh:minCount 1;
    sh:maxCount 36;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonthlyCashFlowShape.
mshape:CashFlowRecordShape sh:property _:n3-1058.
mshape:MonthlyCashFlowShape a sh:NodeShape;
    sh:closed true.
_:n3-1059 sh:path rdf:type;
    sh:hasValue mort:MonthlyCashFlow.
mshape:MonthlyCashFlowShape sh:property _:n3-1059.
_:n3-1060 sh:path mort:closingBalanceUsd;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal.
mshape:MonthlyCashFlowShape sh:property _:n3-1060.
_:n3-1061 sh:path mort:debtServiceUsd;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal;
    sh:minInclusive 0.0.
mshape:MonthlyCashFlowShape sh:property _:n3-1061.
_:n3-1062 sh:path mort:inflowUsd;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal;
    sh:minInclusive 0.0.
mshape:MonthlyCashFlowShape sh:property _:n3-1062.
_:n3-1063 sh:path mort:outflowUsd;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal;
    sh:minInclusive 0.0.
mshape:MonthlyCashFlowShape sh:property _:n3-1063.
_:n3-1064 sh:path mort:periodStart;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:MonthlyCashFlowShape sh:property _:n3-1064.
mshape:BusinessLoanTermsShape a sh:NodeShape;
    sh:targetClass mort:BusinessLoanTerms;
    sh:closed true.
_:n3-1065 sh:path rdf:type;
    sh:hasValue mort:BusinessLoanTerms.
mshape:BusinessLoanTermsShape sh:property _:n3-1065.
_:n3-1066 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:BusinessLoanTermsShape sh:property _:n3-1066.
_:n3-1067 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:BusinessLoanTermsShape sh:property _:n3-1067.
_:n3-1068 sh:path schema:interestRate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal;
    sh:minInclusive 0.0;
    sh:maxInclusive 25.0;
    sh:message "interestRate is the note rate in percent (e.g. 8.25)"@en.
mshape:BusinessLoanTermsShape sh:property _:n3-1068.
_:n3-1069 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:BusinessLoanTermsShape sh:property _:n3-1069.
_:n3-1070 sh:path mort:covenant;
    sh:minCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:FinancialCovenantShape.
mshape:BusinessLoanTermsShape sh:property _:n3-1070.
_:n3-1071 sh:path mort:loanNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:BusinessLoanTermsShape sh:property _:n3-1071.
_:n3-1072 sh:path mort:loanTermMonths;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 6;
    sh:maxInclusive 300.
mshape:BusinessLoanTermsShape sh:property _:n3-1072.
_:n3-1073 sh:path mort:monthlyPrincipalAndInterest;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:BusinessLoanTermsShape sh:property _:n3-1073.
_:n3-1074 sh:path fibo-fbc-dae-dbt:hasBorrower;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:BusinessLoanTermsShape sh:property _:n3-1074.
_:n3-1075 sh:path fibo-loan-ln-ln:hasPrincipalAmount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:BusinessLoanTermsShape sh:property _:n3-1075.
mshape:FinancialCovenantShape a sh:NodeShape;
    sh:closed true.
_:n3-1076 sh:path rdf:type;
    sh:hasValue mort:FinancialCovenant.
mshape:FinancialCovenantShape sh:property _:n3-1076.
_:n3-1077 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:FinancialCovenantShape sh:property _:n3-1077.
_:n3-1078 sh:path mort:covenantMetric;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-1079 rdf:first mort:CovenantMetric-DebtServiceCoverage;
    rdf:rest _:n3-1080.
_:n3-1080 rdf:first mort:CovenantMetric-MinimumAverageBalance;
    rdf:rest rdf:nil.
_:n3-1078 sh:in _:n3-1079.
mshape:FinancialCovenantShape sh:property _:n3-1078.
_:n3-1081 sh:path mort:covenantThreshold;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal;
    sh:minInclusive 0.0.
mshape:FinancialCovenantShape sh:property _:n3-1081.
mshape:CashFlowAssessmentShape a sh:NodeShape;
    sh:targetClass mort:CashFlowAssessment;
    sh:closed true.
_:n3-1082 sh:path rdf:type;
    sh:hasValue mort:CashFlowAssessment.
mshape:CashFlowAssessmentShape sh:property _:n3-1082.
_:n3-1083 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:CashFlowAssessmentShape sh:property _:n3-1083.
_:n3-1084 sh:path dcterms:source;
    sh:minCount 1;
    sh:nodeKind sh:IRI;
    sh:message "the pod resources the measures were taken from"@en.
mshape:CashFlowAssessmentShape sh:property _:n3-1084.
_:n3-1085 sh:path dcterms:subject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:message "the borrower's WebID"@en.
mshape:CashFlowAssessmentShape sh:property _:n3-1085.
_:n3-1086 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:CashFlowAssessmentShape sh:property _:n3-1086.
_:n3-1087 sh:path mort:averageBalanceUsd;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal.
mshape:CashFlowAssessmentShape sh:property _:n3-1087.
_:n3-1088 sh:path mort:checkedAt;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:CashFlowAssessmentShape sh:property _:n3-1088.
_:n3-1089 sh:path mort:covenantsMet;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:boolean.
mshape:CashFlowAssessmentShape sh:property _:n3-1089.
_:n3-1090 sh:path mort:debtServiceCoverageRatio;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal.
mshape:CashFlowAssessmentShape sh:property _:n3-1090.
`,
  "subject-property": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix fibo-fnd-plc-rp: <https://spec.edmcouncil.org/fibo/ontology/FND/Places/RealProperty/>.

mshape:SubjectPropertyShape a sh:NodeShape;
    sh:targetClass schema:SingleFamilyResidence;
    sh:closed true.
_:n3-1091 sh:path rdf:type;
    sh:hasValue schema:SingleFamilyResidence.
mshape:SubjectPropertyShape sh:property _:n3-1091.
_:n3-1092 sh:path rdf:type;
    sh:hasValue fibo-fnd-plc-rp:RealEstate.
mshape:SubjectPropertyShape sh:property _:n3-1092.
_:n3-1093 sh:path schema:address;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PostalAddressShape.
mshape:SubjectPropertyShape sh:property _:n3-1093.
_:n3-1094 sh:path schema:floorSize;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:FloorSizeShape.
mshape:SubjectPropertyShape sh:property _:n3-1094.
_:n3-1095 sh:path schema:numberOfBathroomsTotal;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 0;
    sh:maxInclusive 50.
mshape:SubjectPropertyShape sh:property _:n3-1095.
_:n3-1096 sh:path schema:numberOfBedrooms;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 0;
    sh:maxInclusive 50.
mshape:SubjectPropertyShape sh:property _:n3-1096.
_:n3-1097 sh:path schema:yearBuilt;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 1600;
    sh:maxInclusive 2100.
mshape:SubjectPropertyShape sh:property _:n3-1097.
_:n3-1098 sh:path mort:constructionType;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:SubjectPropertyShape sh:property _:n3-1098.
_:n3-1099 sh:path mort:legalDescription;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:SubjectPropertyShape sh:property _:n3-1099.
_:n3-1100 sh:path mort:parcelNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:SubjectPropertyShape sh:property _:n3-1100.
_:n3-1101 sh:path mort:roofType;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:SubjectPropertyShape sh:property _:n3-1101.
`,
  support: `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix dcterms: <http://purl.org/dc/terms/>.
@prefix sec: <https://w3id.org/security#>.
@prefix odrl: <http://www.w3.org/ns/odrl/2/>.
@prefix foaf: <http://xmlns.com/foaf/0.1/>.
@prefix ldp: <http://www.w3.org/ns/ldp#>.
@prefix pim: <http://www.w3.org/ns/pim/space#>.

mshape:NamedPartyShape a sh:NodeShape;
    sh:closed true.
_:n3-1102 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:NamedPartyShape sh:ignoredProperties _:n3-1102.
_:n3-1103 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:NamedPartyShape sh:property _:n3-1103.
mshape:LineItemShape a sh:NodeShape;
    sh:closed true.
_:n3-1104 sh:path rdf:type;
    sh:hasValue schema:MonetaryAmount.
mshape:LineItemShape sh:property _:n3-1104.
_:n3-1105 sh:path schema:currency;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string.
_:n3-1106 rdf:first "USD";
    rdf:rest rdf:nil.
_:n3-1105 sh:in _:n3-1106.
mshape:LineItemShape sh:property _:n3-1105.
_:n3-1107 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:LineItemShape sh:property _:n3-1107.
_:n3-1108 sh:path schema:value;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal.
mshape:LineItemShape sh:property _:n3-1108.
mshape:FloorSizeShape a sh:NodeShape;
    sh:closed true.
_:n3-1109 sh:path rdf:type;
    sh:hasValue schema:QuantitativeValue.
mshape:FloorSizeShape sh:property _:n3-1109.
_:n3-1110 sh:path schema:unitCode;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string.
_:n3-1111 rdf:first "FTK";
    rdf:rest rdf:nil.
_:n3-1110 sh:in _:n3-1111.
mshape:FloorSizeShape sh:property _:n3-1110.
_:n3-1112 sh:path schema:value;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal;
    sh:minInclusive 1.0.
mshape:FloorSizeShape sh:property _:n3-1112.
mshape:ScoreDisclosureShape a sh:NodeShape;
    sh:closed true.
_:n3-1113 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:ScoreDisclosureShape sh:ignoredProperties _:n3-1113.
_:n3-1114 sh:path dcterms:created;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:ScoreDisclosureShape sh:property _:n3-1114.
_:n3-1115 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:ScoreDisclosureShape sh:property _:n3-1115.
_:n3-1116 sh:path mort:creditScoreValue;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 300;
    sh:maxInclusive 850.
mshape:ScoreDisclosureShape sh:property _:n3-1116.
_:n3-1117 sh:path mort:keyFactor;
    sh:maxCount 5;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:ScoreDisclosureShape sh:property _:n3-1117.
_:n3-1118 sh:path mort:scoreModel;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-1119 rdf:first mort:ScoreModel-ClassicFICO;
    rdf:rest _:n3-1120.
_:n3-1120 rdf:first mort:ScoreModel-FICO8;
    rdf:rest _:n3-1121.
_:n3-1121 rdf:first mort:ScoreModel-VantageScore4;
    rdf:rest rdf:nil.
_:n3-1118 sh:in _:n3-1119.
mshape:ScoreDisclosureShape sh:property _:n3-1118.
mshape:ConstraintShape a sh:NodeShape;
    sh:closed true.
_:n3-1122 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:ConstraintShape sh:ignoredProperties _:n3-1122.
_:n3-1123 sh:path odrl:leftOperand;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-1124 rdf:first odrl:count;
    rdf:rest _:n3-1125.
_:n3-1125 rdf:first odrl:dateTime;
    rdf:rest _:n3-1126.
_:n3-1126 rdf:first odrl:event;
    rdf:rest _:n3-1127.
_:n3-1127 rdf:first odrl:purpose;
    rdf:rest _:n3-1128.
_:n3-1128 rdf:first odrl:timeInterval;
    rdf:rest rdf:nil.
_:n3-1123 sh:in _:n3-1124.
mshape:ConstraintShape sh:property _:n3-1123.
_:n3-1129 sh:path odrl:operator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-1130 rdf:first odrl:eq;
    rdf:rest _:n3-1131.
_:n3-1131 rdf:first odrl:lt;
    rdf:rest _:n3-1132.
_:n3-1132 rdf:first odrl:lteq;
    rdf:rest rdf:nil.
_:n3-1129 sh:in _:n3-1130.
mshape:ConstraintShape sh:property _:n3-1129.
_:n3-1133 sh:path odrl:rightOperand;
    sh:minCount 1;
    sh:maxCount 1.
mshape:ConstraintShape sh:property _:n3-1133.
mshape:PermissionShape a sh:NodeShape;
    sh:closed true.
_:n3-1134 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:PermissionShape sh:ignoredProperties _:n3-1134.
_:n3-1135 sh:path odrl:action;
    sh:minCount 1;
    sh:maxCount 3;
    sh:nodeKind sh:IRI.
_:n3-1136 rdf:first odrl:append;
    rdf:rest _:n3-1137.
_:n3-1137 rdf:first odrl:read;
    rdf:rest _:n3-1138.
_:n3-1138 rdf:first odrl:write;
    rdf:rest rdf:nil.
_:n3-1135 sh:in _:n3-1136.
mshape:PermissionShape sh:property _:n3-1135.
_:n3-1139 sh:path odrl:assignee;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:PermissionShape sh:property _:n3-1139.
_:n3-1140 sh:path odrl:constraint;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:ConstraintShape.
mshape:PermissionShape sh:property _:n3-1140.
_:n3-1141 sh:path odrl:target;
    sh:minCount 1;
    sh:nodeKind sh:IRI.
mshape:PermissionShape sh:property _:n3-1141.
mshape:AgentShape a sh:NodeShape;
    sh:closed true.
_:n3-1142 sh:path ldp:inbox;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:AgentShape sh:property _:n3-1142.
_:n3-1143 sh:path pim:storage;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:AgentShape sh:property _:n3-1143.
_:n3-1144 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:AgentShape sh:property _:n3-1144.
_:n3-1145 sh:path mort:titleVesting;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:AgentShape sh:property _:n3-1145.
_:n3-1146 sh:path sec:assertionMethod;
    sh:nodeKind sh:IRI.
mshape:AgentShape sh:property _:n3-1146.
_:n3-1147 sh:path sec:verificationMethod;
    sh:nodeKind sh:IRI.
mshape:AgentShape sh:property _:n3-1147.
_:n3-1148 sh:path rdf:type;
    sh:minCount 1.
_:n3-1149 rdf:first schema:Person;
    rdf:rest _:n3-1150.
_:n3-1150 rdf:first schema:Organization;
    rdf:rest _:n3-1151.
_:n3-1151 rdf:first foaf:Agent;
    rdf:rest rdf:nil.
_:n3-1148 sh:in _:n3-1149.
mshape:AgentShape sh:property _:n3-1148.
`,
  "title-clear-credential": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix cred: <https://www.w3.org/2018/credentials#>.
@prefix sec: <https://w3id.org/security#>.

mshape:TitleClearCredentialShape a sh:NodeShape;
    sh:targetClass mort:TitleClearCredential;
    sh:closed true.
_:n3-1152 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:TitleClearCredentialShape sh:ignoredProperties _:n3-1152.
_:n3-1153 sh:path rdf:type;
    sh:hasValue mort:TitleClearCredential.
mshape:TitleClearCredentialShape sh:property _:n3-1153.
_:n3-1154 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:TitleClearCredentialShape sh:property _:n3-1154.
_:n3-1155 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:TitleClearCredentialShape sh:property _:n3-1155.
_:n3-1156 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:TitleClearCredentialShape sh:property _:n3-1156.
_:n3-1157 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:TitleClearSubjectShape.
mshape:TitleClearCredentialShape sh:property _:n3-1157.
_:n3-1158 sh:path cred:evidence;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI.
mshape:TitleClearCredentialShape sh:property _:n3-1158.
_:n3-1159 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:TitleClearCredentialShape sh:property _:n3-1159.
_:n3-1160 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:TitleClearCredentialShape sh:property _:n3-1160.
_:n3-1161 sh:path cred:validFrom;
    sh:lessThan cred:validUntil;
    sh:message "valid until must be after valid from"@en.
mshape:TitleClearCredentialShape sh:property _:n3-1161.
_:n3-1162 sh:path cred:validUntil;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:TitleClearCredentialShape sh:property _:n3-1162.
mshape:TitleClearSubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-1163 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:TitleClearSubjectShape sh:ignoredProperties _:n3-1163.
_:n3-1164 sh:path mort:searchedThrough;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date;
    sh:message "searchedThrough is the effective xsd:date through which public records were searched"@en.
mshape:TitleClearSubjectShape sh:property _:n3-1164.
_:n3-1165 sh:path mort:subjectProperty;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PropertyShape.
mshape:TitleClearSubjectShape sh:property _:n3-1165.
_:n3-1166 sh:path mort:titleStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-1167 rdf:first mort:TitleStatus-Clear;
    rdf:rest _:n3-1168.
_:n3-1168 rdf:first mort:TitleStatus-Clouded;
    rdf:rest rdf:nil.
_:n3-1166 sh:in _:n3-1167;
    sh:message "titleStatus must be a concept from mort:TitleStatusScheme"@en.
mshape:TitleClearSubjectShape sh:property _:n3-1166.
`,
  "title-commitment-credential": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.
@prefix cred: <https://www.w3.org/2018/credentials#>.
@prefix sec: <https://w3id.org/security#>.

mshape:TitleCommitmentCredentialShape a sh:NodeShape;
    sh:targetClass mort:TitleCommitmentCredential;
    sh:closed true.
_:n3-1169 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:TitleCommitmentCredentialShape sh:ignoredProperties _:n3-1169.
_:n3-1170 sh:path rdf:type;
    sh:hasValue mort:TitleCommitmentCredential.
mshape:TitleCommitmentCredentialShape sh:property _:n3-1170.
_:n3-1171 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:TitleCommitmentCredentialShape sh:property _:n3-1171.
_:n3-1172 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:TitleCommitmentCredentialShape sh:property _:n3-1172.
_:n3-1173 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:TitleCommitmentCredentialShape sh:property _:n3-1173.
_:n3-1174 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:TitleCommitmentSubjectShape.
mshape:TitleCommitmentCredentialShape sh:property _:n3-1174.
_:n3-1175 sh:path cred:evidence;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI.
mshape:TitleCommitmentCredentialShape sh:property _:n3-1175.
_:n3-1176 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:TitleCommitmentCredentialShape sh:property _:n3-1176.
_:n3-1177 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:TitleCommitmentCredentialShape sh:property _:n3-1177.
_:n3-1178 sh:path cred:validFrom;
    sh:lessThan cred:validUntil;
    sh:message "valid until must be after valid from"@en.
mshape:TitleCommitmentCredentialShape sh:property _:n3-1178.
_:n3-1179 sh:path cred:validUntil;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:TitleCommitmentCredentialShape sh:property _:n3-1179.
mshape:TitleCommitmentSubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-1180 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:TitleCommitmentSubjectShape sh:ignoredProperties _:n3-1180.
_:n3-1181 sh:path schema:identifier;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:TitleCommitmentSubjectShape sh:property _:n3-1181.
_:n3-1182 sh:path mort:loanPolicyAmount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:TitleCommitmentSubjectShape sh:property _:n3-1182.
_:n3-1183 sh:path mort:ownerPolicyAmount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:TitleCommitmentSubjectShape sh:property _:n3-1183.
_:n3-1184 sh:path mort:proposedInsured;
    sh:minCount 1;
    sh:maxCount 2;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:TitleCommitmentSubjectShape sh:property _:n3-1184.
_:n3-1185 sh:path mort:searchedThrough;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:TitleCommitmentSubjectShape sh:property _:n3-1185.
_:n3-1186 sh:path mort:subjectProperty;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PropertyShape.
mshape:TitleCommitmentSubjectShape sh:property _:n3-1186.
_:n3-1187 sh:path mort:titleException;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:TitleCommitmentSubjectShape sh:property _:n3-1187.
_:n3-1188 sh:path mort:titleRequirement;
    sh:minCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:TitleCommitmentSubjectShape sh:property _:n3-1188.
_:n3-1189 sh:path mort:vestedOwner;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:TitleCommitmentSubjectShape sh:property _:n3-1189.
`,
  "trusted-issuer-list": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.

mshape:TrustedIssuerListShape a sh:NodeShape;
    sh:targetClass mort:TrustedIssuerList;
    sh:closed true.
_:n3-1190 sh:path rdf:type;
    sh:hasValue mort:TrustedIssuerList.
mshape:TrustedIssuerListShape sh:property _:n3-1190.
_:n3-1191 sh:path schema:about;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:TrustedIssuerListShape sh:property _:n3-1191.
_:n3-1192 sh:path schema:datePublished;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:TrustedIssuerListShape sh:property _:n3-1192.
_:n3-1193 sh:path schema:datePublished;
    sh:lessThan schema:validThrough;
    sh:message "valid through must be after the publication date"@en.
mshape:TrustedIssuerListShape sh:property _:n3-1193.
_:n3-1194 sh:path schema:itemListElement;
    sh:maxCount 64;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:TrustedIssuerEntryShape.
mshape:TrustedIssuerListShape sh:property _:n3-1194.
_:n3-1195 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:TrustedIssuerListShape sh:property _:n3-1195.
_:n3-1196 sh:path schema:publisher;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:OrganizationShape.
mshape:TrustedIssuerListShape sh:property _:n3-1196.
_:n3-1197 sh:path schema:validThrough;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime;
    sh:message "a trusted-issuer list must say until when it is in force"@en.
mshape:TrustedIssuerListShape sh:property _:n3-1197.
_:n3-1198 sh:path rdf:type;
    sh:hasValue mort:TrustedIssuerList.
_:n3-1199 rdf:first mort:TrustedIssuerList;
    rdf:rest _:n3-1200.
_:n3-1200 rdf:first schema:ItemList;
    rdf:rest rdf:nil.
_:n3-1198 sh:in _:n3-1199.
mshape:TrustedIssuerListShape sh:property _:n3-1198.
mshape:TrustedIssuerEntryShape a sh:NodeShape;
    sh:closed true.
_:n3-1201 sh:path rdf:type;
    sh:hasValue schema:ListItem.
mshape:TrustedIssuerEntryShape sh:property _:n3-1201.
_:n3-1202 sh:path schema:identifier;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:TrustedIssuerEntryShape sh:property _:n3-1202.
_:n3-1203 sh:path schema:item;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:TrustedIssuerEntryShape sh:property _:n3-1203.
_:n3-1204 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:TrustedIssuerEntryShape sh:property _:n3-1204.
_:n3-1205 sh:path schema:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:TrustedIssuerEntryShape sh:property _:n3-1205.
_:n3-1206 sh:path schema:validFrom;
    sh:lessThan schema:validThrough;
    sh:message "valid through must be after valid from"@en.
mshape:TrustedIssuerEntryShape sh:property _:n3-1206.
_:n3-1207 sh:path schema:validThrough;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:TrustedIssuerEntryShape sh:property _:n3-1207.
_:n3-1208 sh:path rdf:type;
    sh:minCount 1;
    sh:maxCount 1;
    sh:hasValue schema:ListItem.
mshape:TrustedIssuerEntryShape sh:property _:n3-1208.
`,
  "underwriting-decision": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix dcterms: <http://purl.org/dc/terms/>.
@prefix fibo-fnd-rel-rel: <https://spec.edmcouncil.org/fibo/ontology/FND/Relations/Relations/>.
@prefix fibo-loan-ln-app: <https://spec.edmcouncil.org/fibo/ontology/LOAN/LoansGeneral/LoanApplications/>.

mshape:UnderwritingDecisionShape a sh:NodeShape;
    sh:targetClass fibo-loan-ln-app:UnderwritingDecision;
    sh:closed true.
_:n3-1209 sh:path rdf:type;
    sh:hasValue fibo-loan-ln-app:UnderwritingDecision.
mshape:UnderwritingDecisionShape sh:property _:n3-1209.
_:n3-1210 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:UnderwritingDecisionShape sh:property _:n3-1210.
_:n3-1211 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:UnderwritingDecisionShape sh:property _:n3-1211.
_:n3-1212 sh:path dcterms:type;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-1213 rdf:first fibo-loan-ln-app:UnderwritingDecision-Approve;
    rdf:rest _:n3-1214.
_:n3-1214 rdf:first fibo-loan-ln-app:UnderwritingDecision-Deny;
    rdf:rest _:n3-1215.
_:n3-1215 rdf:first fibo-loan-ln-app:UnderwritingDecision-Eligible;
    rdf:rest _:n3-1216.
_:n3-1216 rdf:first fibo-loan-ln-app:UnderwritingDecision-Ineligible;
    rdf:rest _:n3-1217.
_:n3-1217 rdf:first fibo-loan-ln-app:UnderwritingDecision-Refer;
    rdf:rest _:n3-1218.
_:n3-1218 rdf:first fibo-loan-ln-app:UnderwritingDecision-UnableToDetermine;
    rdf:rest rdf:nil.
_:n3-1212 sh:in _:n3-1213;
    sh:message "the AUS recommendation must be a FIBO UnderwritingDecision named individual"@en.
mshape:UnderwritingDecisionShape sh:property _:n3-1212.
_:n3-1219 sh:path mort:decisionStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-1220 rdf:first mort:DecisionStatus-Approved;
    rdf:rest _:n3-1221.
_:n3-1221 rdf:first mort:DecisionStatus-ApprovedWithConditions;
    rdf:rest _:n3-1222.
_:n3-1222 rdf:first mort:DecisionStatus-Denied;
    rdf:rest _:n3-1223.
_:n3-1223 rdf:first mort:DecisionStatus-Suspended;
    rdf:rest rdf:nil.
_:n3-1219 sh:in _:n3-1220;
    sh:message "decisionStatus must be a concept from mort:DecisionStatusScheme"@en.
mshape:UnderwritingDecisionShape sh:property _:n3-1219.
_:n3-1224 sh:path mort:underwritingCondition;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:UnderwritingDecisionShape sh:property _:n3-1224.
_:n3-1225 sh:path fibo-fnd-rel-rel:evaluates;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:UnderwritingDecisionShape sh:property _:n3-1225.
_:n3-1226 sh:path fibo-loan-ln-app:hasApprovedAmount;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:UnderwritingDecisionShape sh:property _:n3-1226.
`,
  vehicle: `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.

mshape:VehicleShape a sh:NodeShape;
    sh:closed true.
_:n3-1227 sh:path rdf:type;
    sh:hasValue schema:Car.
mshape:VehicleShape sh:property _:n3-1227.
_:n3-1228 sh:path schema:color;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:VehicleShape sh:property _:n3-1228.
_:n3-1229 sh:path schema:identifier;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:VehicleShape sh:property _:n3-1229.
_:n3-1230 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:VehicleShape sh:property _:n3-1230.
_:n3-1231 sh:path schema:vehicleIdentificationNumber;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^([A-Z0-9]{17})$".
mshape:VehicleShape sh:property _:n3-1231.
`,
  "zk-operand-anchor": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mort: <https://solid-mortgage-vocab.vercel.app/mort#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix cred: <https://www.w3.org/2018/credentials#>.
@prefix sec: <https://w3id.org/security#>.

mshape:ZkOperandAnchorShape a sh:NodeShape;
    sh:targetClass mort:ZkOperandAnchor;
    sh:closed true.
_:n3-1232 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:ZkOperandAnchorShape sh:ignoredProperties _:n3-1232.
_:n3-1233 sh:path rdf:type;
    sh:hasValue mort:ZkOperandAnchor.
mshape:ZkOperandAnchorShape sh:property _:n3-1233.
_:n3-1234 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:ZkOperandAnchorShape sh:property _:n3-1234.
_:n3-1235 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:ZkOperandAnchorShape sh:property _:n3-1235.
_:n3-1236 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:ZkOperandAnchorShape sh:property _:n3-1236.
_:n3-1237 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:ZkOperandAnchorSubjectShape;
    sh:message "credentialSubject must be the holder WebID the verifier matches against the DPoP-bound session"@en.
mshape:ZkOperandAnchorShape sh:property _:n3-1237.
_:n3-1238 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:ZkOperandAnchorShape sh:property _:n3-1238.
_:n3-1239 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:ZkOperandAnchorShape sh:property _:n3-1239.
_:n3-1240 sh:path cred:validFrom;
    sh:lessThan cred:validUntil;
    sh:message "valid until must be after valid from"@en.
mshape:ZkOperandAnchorShape sh:property _:n3-1240.
_:n3-1241 sh:path cred:validUntil;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:ZkOperandAnchorShape sh:property _:n3-1241.
mshape:ZkOperandAnchorSubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-1242 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:ZkOperandAnchorSubjectShape sh:ignoredProperties _:n3-1242.
_:n3-1243 sh:path mort:field;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-1244 rdf:first mort:beneficialOwnershipArrayCommitment;
    rdf:rest _:n3-1245.
_:n3-1245 rdf:first mort:cashFlowScoreValue;
    rdf:rest _:n3-1246.
_:n3-1246 rdf:first mort:creditScoreValue;
    rdf:rest _:n3-1247.
_:n3-1247 rdf:first mort:monthlyGrossIncomeUsd;
    rdf:rest _:n3-1248.
_:n3-1248 rdf:first mort:nsf90Count;
    rdf:rest _:n3-1249.
_:n3-1249 rdf:first mort:ownershipPercentageBps;
    rdf:rest _:n3-1250.
_:n3-1250 rdf:first mort:totalMonthlyDebtUsd;
    rdf:rest rdf:nil.
_:n3-1243 sh:in _:n3-1244;
    sh:message "field must be one of decision 0005's ZK scaled-unit field IRIs, or a business KYB ownership field"@en.
mshape:ZkOperandAnchorSubjectShape sh:property _:n3-1243.
_:n3-1251 sh:path mort:operandEnc;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^(0x[0-9a-f]{1,64})$";
    sh:message "operandEnc must be a 0x-prefixed lowercase hex field element"@en.
mshape:ZkOperandAnchorSubjectShape sh:property _:n3-1251.
`,
} as const;

/** Document keys of the bundled SHACL shapes. */
export type ShapesDocumentKey = keyof typeof SHAPES_TURTLE;

// The two lists below are marked pure so a bundler drops this module from any chunk that does
// not use it: the package index re-exports them, and an unmarked top-level call would pull
// every shape's Turtle into each app's first load, though only the lazily loaded validator
// (shacl-validator.ts) reads it.

/** Every bundled shapes document, in one Turtle-parseable list. */
export const ALL_SHAPES_DOCUMENTS: readonly string[] = /* @__PURE__ */ Object.values(SHAPES_TURTLE);

/** File stem of the 67 bundled shapes documents. */
export const SHAPES_DOCUMENT_KEYS = /* @__PURE__ */ Object.keys(
  SHAPES_TURTLE,
) as readonly ShapesDocumentKey[];
