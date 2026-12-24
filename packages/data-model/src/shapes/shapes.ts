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
@prefix fhir: <http://hl7.org/fhir/>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.

mshape:AllergyIntoleranceShape a sh:NodeShape;
    sh:targetClass fhir:AllergyIntolerance;
    sh:closed true.
_:n3-40 sh:path rdf:type.
_:n3-41 rdf:first fhir:AllergyIntolerance;
    rdf:rest rdf:nil.
_:n3-40 sh:in _:n3-41.
mshape:AllergyIntoleranceShape sh:property _:n3-40.
_:n3-42 sh:path fhir:nodeRole;
    sh:maxCount 1.
_:n3-43 rdf:first fhir:treeRoot;
    rdf:rest rdf:nil.
_:n3-42 sh:in _:n3-43.
mshape:AllergyIntoleranceShape sh:property _:n3-42.
_:n3-44 sh:path fhir:id;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirIdShape.
mshape:AllergyIntoleranceShape sh:property _:n3-44.
_:n3-45 sh:path fhir:clinicalStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirCodeableConceptShape.
mshape:AllergyIntoleranceShape sh:property _:n3-45.
_:n3-46 sh:path fhir:verificationStatus;
    sh:maxCount 1;
    sh:node mshape:FhirCodeableConceptShape.
mshape:AllergyIntoleranceShape sh:property _:n3-46.
_:n3-47 sh:path fhir:category;
    sh:maxCount 1.
mshape:AllergyIntoleranceShape sh:property _:n3-47.
_:n3-49 rdf:first fhir:category;
    rdf:rest _:n3-50.
_:n3-50 rdf:first _:n3-51.
_:n3-51 sh:zeroOrMorePath rdf:rest.
_:n3-50 rdf:rest _:n3-52.
_:n3-52 rdf:first rdf:first;
    rdf:rest _:n3-53.
_:n3-53 rdf:first fhir:v;
    rdf:rest rdf:nil.
_:n3-48 sh:path _:n3-49.
_:n3-54 rdf:first "food";
    rdf:rest _:n3-55.
_:n3-55 rdf:first "medication";
    rdf:rest _:n3-56.
_:n3-56 rdf:first "environment";
    rdf:rest _:n3-57.
_:n3-57 rdf:first "biologic";
    rdf:rest rdf:nil.
_:n3-48 sh:in _:n3-54.
mshape:AllergyIntoleranceShape sh:property _:n3-48.
_:n3-58 sh:path fhir:criticality;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:AllergyIntoleranceShape sh:property _:n3-58.
_:n3-60 rdf:first fhir:criticality;
    rdf:rest _:n3-61.
_:n3-61 rdf:first fhir:v;
    rdf:rest rdf:nil.
_:n3-59 sh:path _:n3-60.
_:n3-62 rdf:first "low";
    rdf:rest _:n3-63.
_:n3-63 rdf:first "high";
    rdf:rest _:n3-64.
_:n3-64 rdf:first "unable-to-assess";
    rdf:rest rdf:nil.
_:n3-59 sh:in _:n3-62.
mshape:AllergyIntoleranceShape sh:property _:n3-59.
_:n3-65 sh:path fhir:code;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirRxNormConceptShape.
mshape:AllergyIntoleranceShape sh:property _:n3-65.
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
_:n3-68 sh:path fhir:note;
    sh:maxCount 1.
mshape:AllergyIntoleranceShape sh:property _:n3-68.
_:n3-70 rdf:first fhir:note;
    rdf:rest _:n3-71.
_:n3-71 rdf:first _:n3-72.
_:n3-72 sh:zeroOrMorePath rdf:rest.
_:n3-71 rdf:rest _:n3-73.
_:n3-73 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-69 sh:path _:n3-70;
    sh:node mshape:FhirAnnotationShape.
mshape:AllergyIntoleranceShape sh:property _:n3-69.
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
_:n3-84 sh:path cred:validUntil;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:AppraisalCredentialShape sh:property _:n3-84.
_:n3-85 sh:path cred:validFrom;
    sh:lessThan cred:validUntil.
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
_:n3-103 sh:path cred:validUntil;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:AssetCredentialShape sh:property _:n3-103.
_:n3-104 sh:path cred:validFrom;
    sh:lessThan cred:validUntil.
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
_:n3-130 sh:path cred:validUntil;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:CashFlowCredentialShape sh:property _:n3-130.
_:n3-131 sh:path cred:validFrom;
    sh:lessThan cred:validUntil.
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
_:n3-228 sh:path status:statusListCredential;
    sh:pattern "^https?://";
    sh:message "statusListCredential must be the http(s) IRI of the status list credential".
mshape:BitstringStatusListEntryShape sh:property _:n3-228.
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
_:n3-229 sh:path rdf:type;
    sh:hasValue dpv:ConsentReceipt.
mshape:ConsentReceiptShape sh:property _:n3-229.
_:n3-230 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:ConsentReceiptShape sh:property _:n3-230.
_:n3-231 sh:path odrl:target;
    sh:minCount 1;
    sh:nodeKind sh:IRI.
mshape:ConsentReceiptShape sh:property _:n3-231.
_:n3-232 sh:path dpv:hasConsentStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-233 rdf:first dpv:ConsentExpired;
    rdf:rest _:n3-234.
_:n3-234 rdf:first dpv:ConsentGiven;
    rdf:rest _:n3-235.
_:n3-235 rdf:first dpv:ConsentWithdrawn;
    rdf:rest rdf:nil.
_:n3-232 sh:in _:n3-233.
mshape:ConsentReceiptShape sh:property _:n3-232.
_:n3-236 sh:path dpv:hasDataController;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:ConsentReceiptShape sh:property _:n3-236.
_:n3-237 sh:path dpv:hasDataSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:ConsentReceiptShape sh:property _:n3-237.
_:n3-238 sh:path dpv:hasPolicy;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:ConsentReceiptShape sh:property _:n3-238.
_:n3-239 sh:path dpv:hasPurpose;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:ConsentReceiptShape sh:property _:n3-239.
`,
  "contact-details": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.

mshape:ContactDetailsShape a sh:NodeShape;
    sh:targetClass schema:ContactPoint;
    sh:closed true.
_:n3-240 sh:path rdf:type;
    sh:hasValue schema:ContactPoint.
mshape:ContactDetailsShape sh:property _:n3-240.
_:n3-241 sh:path schema:address;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PostalAddressShape.
mshape:ContactDetailsShape sh:property _:n3-241.
_:n3-242 sh:path schema:email;
    sh:minCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:ContactDetailsShape sh:property _:n3-242.
_:n3-243 sh:path schema:telephone;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:ContactDetailsShape sh:property _:n3-243.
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
_:n3-244 sh:path rdf:type;
    sh:hasValue mort:CredentialPointer.
mshape:CredentialPointerShape sh:property _:n3-244.
_:n3-245 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:CredentialPointerShape sh:property _:n3-245.
_:n3-246 sh:path dcterms:type;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:CredentialPointerShape sh:property _:n3-246.
_:n3-247 sh:path schema:sha256;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^([0-9a-f]{64})$".
mshape:CredentialPointerShape sh:property _:n3-247.
_:n3-248 sh:path schema:url;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:CredentialPointerShape sh:property _:n3-248.
_:n3-249 sh:path mort:asOf;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:CredentialPointerShape sh:property _:n3-249.
_:n3-250 sh:path mort:checkedAt;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:CredentialPointerShape sh:property _:n3-250.
_:n3-251 sh:path mort:loanNumber;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:CredentialPointerShape sh:property _:n3-251.
_:n3-252 sh:path mort:signatureVerified;
    sh:maxCount 1;
    sh:datatype xsd:boolean.
mshape:CredentialPointerShape sh:property _:n3-252.
_:n3-253 sh:path mort:statusChecked;
    sh:maxCount 1;
    sh:datatype xsd:boolean.
mshape:CredentialPointerShape sh:property _:n3-253.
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
_:n3-254 sh:path rdf:type;
    sh:hasValue mort:CreditReport.
mshape:CreditReportShape sh:property _:n3-254.
_:n3-255 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:CreditReportShape sh:property _:n3-255.
_:n3-256 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:CreditReportShape sh:property _:n3-256.
_:n3-257 sh:path schema:identifier;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:CreditReportShape sh:property _:n3-257.
_:n3-258 sh:path mort:authorisedBy;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:CreditReportShape sh:property _:n3-258.
_:n3-259 sh:path mort:loanNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:CreditReportShape sh:property _:n3-259.
_:n3-260 sh:path mort:permissiblePurpose;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:CreditReportShape sh:property _:n3-260.
_:n3-261 sh:path mort:scoreDisclosure;
    sh:minCount 1;
    sh:maxCount 3;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:ScoreDisclosureShape.
mshape:CreditReportShape sh:property _:n3-261.
_:n3-262 sh:path mort:totalMonthlyDebtUsd;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 0;
    sh:maxInclusive 9999.
mshape:CreditReportShape sh:property _:n3-262.
_:n3-263 sh:path fibo-fbc-dae-dbt:hasBorrower;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:CreditReportShape sh:property _:n3-263.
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
_:n3-264 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:CreditScoreCredentialShape sh:ignoredProperties _:n3-264.
_:n3-265 sh:path rdf:type;
    sh:hasValue mort:CreditScoreCredential.
mshape:CreditScoreCredentialShape sh:property _:n3-265.
_:n3-266 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:CreditScoreCredentialShape sh:property _:n3-266.
_:n3-267 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:CreditScoreCredentialShape sh:property _:n3-267.
_:n3-268 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:CreditScoreCredentialShape sh:property _:n3-268.
_:n3-269 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:CreditScoreSubjectShape.
mshape:CreditScoreCredentialShape sh:property _:n3-269.
_:n3-270 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:CreditScoreCredentialShape sh:property _:n3-270.
_:n3-271 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:CreditScoreCredentialShape sh:property _:n3-271.
_:n3-272 sh:path cred:validUntil;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:CreditScoreCredentialShape sh:property _:n3-272.
_:n3-273 sh:path cred:validFrom;
    sh:lessThan cred:validUntil.
mshape:CreditScoreCredentialShape sh:property _:n3-273.
mshape:CreditScoreSubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-274 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:CreditScoreSubjectShape sh:ignoredProperties _:n3-274.
_:n3-275 sh:path mort:creditScoreValue;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 300;
    sh:maxInclusive 850;
    sh:message "creditScoreValue must fit decision 0005's 3-digit budget (300..850)"@en.
mshape:CreditScoreSubjectShape sh:property _:n3-275.
_:n3-276 sh:path mort:scoreModel;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-277 rdf:first mort:ScoreModel-FICO8;
    rdf:rest rdf:nil.
_:n3-276 sh:in _:n3-277;
    sh:message "scoreModel must be a concept from mort:ScoreModelScheme"@en.
mshape:CreditScoreSubjectShape sh:property _:n3-276.
_:n3-278 sh:path mort:totalMonthlyDebtUsd;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 0;
    sh:maxInclusive 9999;
    sh:message "totalMonthlyDebtUsd must fit decision 0005's 4-digit budget (0..9999 whole USD/month)"@en.
mshape:CreditScoreSubjectShape sh:property _:n3-278.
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
_:n3-279 sh:path rdf:type;
    sh:hasValue mort:DamageReport.
mshape:DamageReportShape sh:property _:n3-279.
_:n3-280 sh:path dcterms:created;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:DamageReportShape sh:property _:n3-280.
_:n3-281 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:DamageReportShape sh:property _:n3-281.
_:n3-282 sh:path schema:about;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:DamageReportShape sh:property _:n3-282.
_:n3-283 sh:path schema:description;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:DamageReportShape sh:property _:n3-283.
_:n3-284 sh:path schema:image;
    sh:minCount 1;
    sh:nodeKind sh:IRI.
mshape:DamageReportShape sh:property _:n3-284.
_:n3-285 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:DamageReportShape sh:property _:n3-285.
_:n3-286 sh:path mort:damageItem;
    sh:minCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:DamageReportShape sh:property _:n3-286.
_:n3-287 sh:path mort:vehicle;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:VehicleShape.
mshape:DamageReportShape sh:property _:n3-287.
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
_:n3-288 sh:path rdf:type;
    sh:hasValue dprod:DataProduct.
mshape:DataProductShape sh:property _:n3-288.
_:n3-289 sh:path dcterms:description;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:DataProductShape sh:property _:n3-289.
_:n3-290 sh:path dcterms:modified;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:DataProductShape sh:property _:n3-290.
_:n3-291 sh:path dcterms:title;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:DataProductShape sh:property _:n3-291.
_:n3-292 sh:path odrl:hasPolicy;
    sh:nodeKind sh:IRI.
mshape:DataProductShape sh:property _:n3-292.
_:n3-293 sh:path dprod:dataProductOwner;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:DataProductShape sh:property _:n3-293.
_:n3-294 sh:path dprod:outputPort;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:DataServiceShape.
mshape:DataProductShape sh:property _:n3-294.
_:n3-295 sh:path dprod:purpose;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:DataProductShape sh:property _:n3-295.
_:n3-296 sh:path dpv:hasPurpose;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:DataProductShape sh:property _:n3-296.
mshape:DataServiceShape a sh:NodeShape;
    sh:closed true.
_:n3-297 sh:path rdf:type;
    sh:hasValue dcat:DataService.
mshape:DataServiceShape sh:property _:n3-297.
_:n3-298 sh:path dcat:endpointURL;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:DataServiceShape sh:property _:n3-298.
`,
  "discharge-summary": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix fhir: <http://hl7.org/fhir/>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.

mshape:DischargeSummaryShape a sh:NodeShape;
    sh:targetClass fhir:Composition;
    sh:closed true.
_:n3-299 sh:path rdf:type.
_:n3-300 rdf:first fhir:Composition;
    rdf:rest rdf:nil.
_:n3-299 sh:in _:n3-300.
mshape:DischargeSummaryShape sh:property _:n3-299.
_:n3-301 sh:path fhir:nodeRole;
    sh:maxCount 1.
_:n3-302 rdf:first fhir:treeRoot;
    rdf:rest rdf:nil.
_:n3-301 sh:in _:n3-302.
mshape:DischargeSummaryShape sh:property _:n3-301.
_:n3-303 sh:path fhir:id;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirIdShape.
mshape:DischargeSummaryShape sh:property _:n3-303.
_:n3-304 sh:path fhir:status;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:DischargeSummaryShape sh:property _:n3-304.
_:n3-306 rdf:first fhir:status;
    rdf:rest _:n3-307.
_:n3-307 rdf:first fhir:v;
    rdf:rest rdf:nil.
_:n3-305 sh:path _:n3-306.
_:n3-308 rdf:first "preliminary";
    rdf:rest _:n3-309.
_:n3-309 rdf:first "final";
    rdf:rest _:n3-310.
_:n3-310 rdf:first "amended";
    rdf:rest rdf:nil.
_:n3-305 sh:in _:n3-308.
mshape:DischargeSummaryShape sh:property _:n3-305.
_:n3-311 sh:path fhir:type;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirCodeableConceptShape.
mshape:DischargeSummaryShape sh:property _:n3-311.
_:n3-313 rdf:first fhir:type;
    rdf:rest _:n3-314.
_:n3-314 rdf:first fhir:coding;
    rdf:rest _:n3-315.
_:n3-315 rdf:first _:n3-316.
_:n3-316 sh:zeroOrMorePath rdf:rest.
_:n3-315 rdf:rest _:n3-317.
_:n3-317 rdf:first rdf:first;
    rdf:rest _:n3-318.
_:n3-318 rdf:first fhir:code;
    rdf:rest _:n3-319.
_:n3-319 rdf:first fhir:v;
    rdf:rest rdf:nil.
_:n3-312 sh:path _:n3-313;
    sh:minCount 1.
_:n3-320 rdf:first "18842-5";
    rdf:rest rdf:nil.
_:n3-312 sh:in _:n3-320.
mshape:DischargeSummaryShape sh:property _:n3-312.
_:n3-321 sh:path fhir:subject;
    sh:minCount 1;
    sh:maxCount 1.
mshape:DischargeSummaryShape sh:property _:n3-321.
_:n3-323 rdf:first fhir:subject;
    rdf:rest _:n3-324.
_:n3-324 rdf:first _:n3-325.
_:n3-325 sh:zeroOrMorePath rdf:rest.
_:n3-324 rdf:rest _:n3-326.
_:n3-326 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-322 sh:path _:n3-323;
    sh:minCount 1;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:DischargeSummaryShape sh:property _:n3-322.
_:n3-327 sh:path fhir:date;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirDateTimeShape.
mshape:DischargeSummaryShape sh:property _:n3-327.
_:n3-328 sh:path fhir:author;
    sh:minCount 1;
    sh:maxCount 1.
mshape:DischargeSummaryShape sh:property _:n3-328.
_:n3-330 rdf:first fhir:author;
    rdf:rest _:n3-331.
_:n3-331 rdf:first _:n3-332.
_:n3-332 sh:zeroOrMorePath rdf:rest.
_:n3-331 rdf:rest _:n3-333.
_:n3-333 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-329 sh:path _:n3-330;
    sh:minCount 1;
    sh:node mshape:FhirReferenceShape.
mshape:DischargeSummaryShape sh:property _:n3-329.
_:n3-334 sh:path fhir:title;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:DischargeSummaryShape sh:property _:n3-334.
_:n3-335 sh:path fhir:note;
    sh:maxCount 1.
mshape:DischargeSummaryShape sh:property _:n3-335.
_:n3-337 rdf:first fhir:note;
    rdf:rest _:n3-338.
_:n3-338 rdf:first _:n3-339.
_:n3-339 sh:zeroOrMorePath rdf:rest.
_:n3-338 rdf:rest _:n3-340.
_:n3-340 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-336 sh:path _:n3-337;
    sh:node mshape:FhirAnnotationShape.
mshape:DischargeSummaryShape sh:property _:n3-336.
_:n3-341 sh:path fhir:section;
    sh:minCount 1;
    sh:maxCount 1.
mshape:DischargeSummaryShape sh:property _:n3-341.
_:n3-343 rdf:first fhir:section;
    rdf:rest _:n3-344.
_:n3-344 rdf:first _:n3-345.
_:n3-345 sh:zeroOrMorePath rdf:rest.
_:n3-344 rdf:rest _:n3-346.
_:n3-346 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-342 sh:path _:n3-343;
    sh:minCount 1;
    sh:node mshape:CompositionSectionShape.
mshape:DischargeSummaryShape sh:property _:n3-342.
mshape:CompositionSectionShape a sh:NodeShape;
    sh:closed true.
_:n3-347 sh:path fhir:title;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:CompositionSectionShape sh:property _:n3-347.
_:n3-348 sh:path fhir:entry;
    sh:maxCount 1.
mshape:CompositionSectionShape sh:property _:n3-348.
_:n3-350 rdf:first fhir:entry;
    rdf:rest _:n3-351.
_:n3-351 rdf:first _:n3-352.
_:n3-352 sh:zeroOrMorePath rdf:rest.
_:n3-351 rdf:rest _:n3-353.
_:n3-353 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-349 sh:path _:n3-350;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:CompositionSectionShape sh:property _:n3-349.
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
_:n3-373 sh:path cred:validUntil;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:EmploymentIncomeCredentialShape sh:property _:n3-373.
_:n3-374 sh:path cred:validFrom;
    sh:lessThan cred:validUntil.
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
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix fhir: <http://hl7.org/fhir/>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.

mshape:EncounterRecordShape a sh:NodeShape;
    sh:targetClass fhir:Encounter;
    sh:closed true.
_:n3-380 sh:path rdf:type.
_:n3-381 rdf:first fhir:Encounter;
    rdf:rest rdf:nil.
_:n3-380 sh:in _:n3-381.
mshape:EncounterRecordShape sh:property _:n3-380.
_:n3-382 sh:path fhir:nodeRole;
    sh:maxCount 1.
_:n3-383 rdf:first fhir:treeRoot;
    rdf:rest rdf:nil.
_:n3-382 sh:in _:n3-383.
mshape:EncounterRecordShape sh:property _:n3-382.
_:n3-384 sh:path fhir:id;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirIdShape.
mshape:EncounterRecordShape sh:property _:n3-384.
_:n3-385 sh:path fhir:status;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:EncounterRecordShape sh:property _:n3-385.
_:n3-387 rdf:first fhir:status;
    rdf:rest _:n3-388.
_:n3-388 rdf:first fhir:v;
    rdf:rest rdf:nil.
_:n3-386 sh:path _:n3-387.
_:n3-389 rdf:first "planned";
    rdf:rest _:n3-390.
_:n3-390 rdf:first "in-progress";
    rdf:rest _:n3-391.
_:n3-391 rdf:first "completed";
    rdf:rest _:n3-392.
_:n3-392 rdf:first "cancelled";
    rdf:rest rdf:nil.
_:n3-386 sh:in _:n3-389.
mshape:EncounterRecordShape sh:property _:n3-386.
_:n3-393 sh:path fhir:subject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:EncounterRecordShape sh:property _:n3-393.
_:n3-394 sh:path fhir:serviceProvider;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:EncounterRecordShape sh:property _:n3-394.
_:n3-395 sh:path fhir:actualPeriod;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirPeriodShape.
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
_:n3-413 sh:path cred:validUntil;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:EvidenceOfInsuranceCredentialShape sh:property _:n3-413.
_:n3-414 sh:path cred:validFrom;
    sh:lessThan cred:validUntil.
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
_:n3-418 sh:path schema:validThrough;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:EvidenceOfInsuranceSubjectShape sh:property _:n3-418.
_:n3-419 sh:path mort:annualPremium;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:EvidenceOfInsuranceSubjectShape sh:property _:n3-419.
_:n3-420 sh:path mort:deductible;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:EvidenceOfInsuranceSubjectShape sh:property _:n3-420.
_:n3-421 sh:path mort:dwellingCoverage;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:EvidenceOfInsuranceSubjectShape sh:property _:n3-421.
_:n3-422 sh:path mort:loanNumber;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:EvidenceOfInsuranceSubjectShape sh:property _:n3-422.
_:n3-423 sh:path mort:mortgageeClause;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:EvidenceOfInsuranceSubjectShape sh:property _:n3-423.
_:n3-424 sh:path mort:subjectProperty;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PropertyShape.
mshape:EvidenceOfInsuranceSubjectShape sh:property _:n3-424.
_:n3-425 sh:path schema:validFrom;
    sh:lessThan schema:validThrough.
mshape:EvidenceOfInsuranceSubjectShape sh:property _:n3-425.
`,
  "fhir-support": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix fhir: <http://hl7.org/fhir/>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.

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
    sh:pattern "^[A-Za-z0-9.-]{1,64}$".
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
    sh:minInclusive 0.
mshape:FhirDecimalShape sh:property _:n3-430.
mshape:FhirCodingShape a sh:NodeShape;
    sh:closed true.
_:n3-431 sh:path fhir:system;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirUriShape.
mshape:FhirCodingShape sh:property _:n3-431.
_:n3-432 sh:path fhir:code;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:FhirCodingShape sh:property _:n3-432.
_:n3-433 sh:path fhir:display;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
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
mshape:FhirRxNormConceptShape a sh:NodeShape;
    sh:closed true.
_:n3-441 sh:path fhir:coding;
    sh:minCount 1;
    sh:maxCount 1.
mshape:FhirRxNormConceptShape sh:property _:n3-441.
_:n3-443 rdf:first fhir:coding;
    rdf:rest _:n3-444.
_:n3-444 rdf:first _:n3-445.
_:n3-445 sh:zeroOrMorePath rdf:rest.
_:n3-444 rdf:rest _:n3-446.
_:n3-446 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-442 sh:path _:n3-443;
    sh:minCount 1;
    sh:node mshape:FhirCodingShape.
mshape:FhirRxNormConceptShape sh:property _:n3-442.
_:n3-448 rdf:first fhir:coding;
    rdf:rest _:n3-449.
_:n3-449 rdf:first _:n3-450.
_:n3-450 sh:zeroOrMorePath rdf:rest.
_:n3-449 rdf:rest _:n3-451.
_:n3-451 rdf:first rdf:first;
    rdf:rest _:n3-452.
_:n3-452 rdf:first fhir:system;
    rdf:rest _:n3-453.
_:n3-453 rdf:first fhir:v;
    rdf:rest rdf:nil.
_:n3-447 sh:path _:n3-448.
_:n3-454 rdf:first "http://www.nlm.nih.gov/research/umls/rxnorm"^^xsd:anyURI;
    rdf:rest rdf:nil.
_:n3-447 sh:in _:n3-454.
mshape:FhirRxNormConceptShape sh:property _:n3-447.
_:n3-455 sh:path fhir:text;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:FhirRxNormConceptShape sh:property _:n3-455.
mshape:FhirReferenceShape a sh:NodeShape;
    sh:closed true.
_:n3-456 sh:path fhir:reference;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:FhirReferenceShape sh:property _:n3-456.
_:n3-457 sh:path fhir:link;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:FhirReferenceShape sh:property _:n3-457.
_:n3-458 sh:path fhir:display;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:FhirReferenceShape sh:property _:n3-458.
mshape:FhirLinkedReferenceShape a sh:NodeShape;
    sh:node mshape:FhirReferenceShape.
_:n3-459 sh:path fhir:link;
    sh:minCount 1.
mshape:FhirLinkedReferenceShape sh:property _:n3-459.
_:n3-460 sh:path fhir:reference;
    sh:minCount 1.
mshape:FhirLinkedReferenceShape sh:property _:n3-460.
mshape:FhirMedicineShape a sh:NodeShape;
    sh:closed true.
_:n3-461 sh:path fhir:concept;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirRxNormConceptShape.
mshape:FhirMedicineShape sh:property _:n3-461.
mshape:FhirDosageShape a sh:NodeShape;
    sh:closed true.
_:n3-462 sh:path fhir:text;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:FhirDosageShape sh:property _:n3-462.
mshape:FhirAnnotationShape a sh:NodeShape;
    sh:closed true.
_:n3-463 sh:path fhir:text;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:FhirAnnotationShape sh:property _:n3-463.
mshape:FhirQuantityShape a sh:NodeShape;
    sh:closed true.
_:n3-464 sh:path fhir:value;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirDecimalShape.
mshape:FhirQuantityShape sh:property _:n3-464.
_:n3-465 sh:path fhir:unit;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:FhirQuantityShape sh:property _:n3-465.
mshape:FhirPeriodShape a sh:NodeShape;
    sh:closed true.
_:n3-466 sh:path fhir:start;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirDateTimeShape.
mshape:FhirPeriodShape sh:property _:n3-466.
_:n3-467 sh:path fhir:end;
    sh:maxCount 1;
    sh:node mshape:FhirDateTimeShape.
mshape:FhirPeriodShape sh:property _:n3-467.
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
_:n3-468 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:IdentityCredentialShape sh:ignoredProperties _:n3-468.
_:n3-469 sh:path rdf:type;
    sh:hasValue mort:IdentityCredential.
mshape:IdentityCredentialShape sh:property _:n3-469.
_:n3-470 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:IdentityCredentialShape sh:property _:n3-470.
_:n3-471 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:IdentityCredentialShape sh:property _:n3-471.
_:n3-472 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:IdentityCredentialShape sh:property _:n3-472.
_:n3-473 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:IdentitySubjectShape.
mshape:IdentityCredentialShape sh:property _:n3-473.
_:n3-474 sh:path cred:evidence;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI.
mshape:IdentityCredentialShape sh:property _:n3-474.
_:n3-475 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:IdentityCredentialShape sh:property _:n3-475.
_:n3-476 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:IdentityCredentialShape sh:property _:n3-476.
_:n3-477 sh:path cred:validUntil;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:IdentityCredentialShape sh:property _:n3-477.
_:n3-478 sh:path cred:validFrom;
    sh:lessThan cred:validUntil.
mshape:IdentityCredentialShape sh:property _:n3-478.
mshape:IdentitySubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-479 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:IdentitySubjectShape sh:ignoredProperties _:n3-479.
_:n3-480 sh:path schema:address;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PostalAddressShape.
mshape:IdentitySubjectShape sh:property _:n3-480.
_:n3-481 sh:path schema:birthDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:IdentitySubjectShape sh:property _:n3-481.
_:n3-482 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:IdentitySubjectShape sh:property _:n3-482.
_:n3-483 sh:path mort:taxIdLast4;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^([0-9]{4})$";
    sh:message "taxIdLast4 is exactly four digits; the full identifier never enters the pod"@en.
mshape:IdentitySubjectShape sh:property _:n3-483.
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
_:n3-484 sh:path rdf:type;
    sh:hasValue as:Announce.
mshape:InboxMessageShape sh:property _:n3-484.
_:n3-485 sh:path dcterms:type;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-486 rdf:first mort:MessageKind-AppraisalDelivery;
    rdf:rest _:n3-487.
_:n3-487 rdf:first mort:MessageKind-CasefileSubmission;
    rdf:rest _:n3-488.
_:n3-488 rdf:first mort:MessageKind-ClosingConfirmation;
    rdf:rest _:n3-489.
_:n3-489 rdf:first mort:MessageKind-ClosingInstructions;
    rdf:rest _:n3-490.
_:n3-490 rdf:first mort:MessageKind-CommitmentDelivery;
    rdf:rest _:n3-491.
_:n3-491 rdf:first mort:MessageKind-CreditReportDelivery;
    rdf:rest _:n3-492.
_:n3-492 rdf:first mort:MessageKind-CreditReportOrder;
    rdf:rest _:n3-493.
_:n3-493 rdf:first mort:MessageKind-FindingsDelivery;
    rdf:rest _:n3-494.
_:n3-494 rdf:first mort:MessageKind-LoanDelivery;
    rdf:rest _:n3-495.
_:n3-495 rdf:first mort:MessageKind-PayoutConfirmation;
    rdf:rest _:n3-496.
_:n3-496 rdf:first mort:MessageKind-PurchaseConfirmation;
    rdf:rest _:n3-497.
_:n3-497 rdf:first mort:MessageKind-RecordingConfirmation;
    rdf:rest _:n3-498.
_:n3-498 rdf:first mort:MessageKind-RecordingSubmission;
    rdf:rest _:n3-499.
_:n3-499 rdf:first mort:MessageKind-RefreshDelivery;
    rdf:rest _:n3-500.
_:n3-500 rdf:first mort:MessageKind-RefreshRequest;
    rdf:rest _:n3-501.
_:n3-501 rdf:first mort:MessageKind-RepairAuthorisation;
    rdf:rest _:n3-502.
_:n3-502 rdf:first mort:MessageKind-RepairCompletion;
    rdf:rest _:n3-503.
_:n3-503 rdf:first mort:MessageKind-RepairReferral;
    rdf:rest _:n3-504.
_:n3-504 rdf:first mort:MessageKind-RepaymentFurnishing;
    rdf:rest _:n3-505.
_:n3-505 rdf:first mort:MessageKind-ScoreDelivery;
    rdf:rest _:n3-506.
_:n3-506 rdf:first mort:MessageKind-ScoreInquiry;
    rdf:rest _:n3-507.
_:n3-507 rdf:first mort:MessageKind-ServiceOrder;
    rdf:rest _:n3-508.
_:n3-508 rdf:first mort:MessageKind-ServicingBoarding;
    rdf:rest rdf:nil.
_:n3-485 sh:in _:n3-486;
    sh:message "dcterms:type must be a concept from mort:MessageKindScheme"@en.
mshape:InboxMessageShape sh:property _:n3-485.
_:n3-509 sh:path mort:loanNumber;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:InboxMessageShape sh:property _:n3-509.
_:n3-510 sh:path as:actor;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:InboxMessageShape sh:property _:n3-510.
_:n3-511 sh:path as:inReplyTo;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:InboxMessageShape sh:property _:n3-511.
_:n3-512 sh:path as:object;
    sh:nodeKind sh:IRI.
mshape:InboxMessageShape sh:property _:n3-512.
_:n3-513 sh:path as:published;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:InboxMessageShape sh:property _:n3-513.
_:n3-514 sh:path as:summary;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:InboxMessageShape sh:property _:n3-514.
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
_:n3-515 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:BeneficialOwnershipCredentialShape sh:ignoredProperties _:n3-515.
_:n3-516 sh:path rdf:type;
    sh:hasValue mort:BeneficialOwnershipCredential.
mshape:BeneficialOwnershipCredentialShape sh:property _:n3-516.
_:n3-517 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:BeneficialOwnershipCredentialShape sh:property _:n3-517.
_:n3-518 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:BeneficialOwnershipCredentialShape sh:property _:n3-518.
_:n3-519 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:BeneficialOwnershipCredentialShape sh:property _:n3-519.
_:n3-520 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:BeneficialOwnershipSubjectShape.
mshape:BeneficialOwnershipCredentialShape sh:property _:n3-520.
_:n3-521 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:BeneficialOwnershipCredentialShape sh:property _:n3-521.
_:n3-522 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:BeneficialOwnershipCredentialShape sh:property _:n3-522.
_:n3-523 sh:path cred:validUntil;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:BeneficialOwnershipCredentialShape sh:property _:n3-523.
_:n3-524 sh:path cred:validFrom;
    sh:lessThan cred:validUntil.
mshape:BeneficialOwnershipCredentialShape sh:property _:n3-524.
mshape:BeneficialOwnershipSubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-525 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:BeneficialOwnershipSubjectShape sh:ignoredProperties _:n3-525.
_:n3-526 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:BeneficialOwnershipSubjectShape sh:property _:n3-526.
_:n3-527 sh:path fibo-be-oac-opty:hasDirectOwnership;
    sh:minCount 1;
    sh:maxCount 8;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:EntityOwnershipShape;
    sh:message "between one and eight direct owners (the completeness circuit has eight slots)"@en.
mshape:BeneficialOwnershipSubjectShape sh:property _:n3-527.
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
_:n3-528 sh:path rdf:type;
    sh:hasValue mort:CddDecisionRecord.
mshape:CddDecisionRecordShape sh:property _:n3-528.
_:n3-529 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:CddDecisionRecordShape sh:property _:n3-529.
_:n3-530 sh:path dcterms:subject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:message "the customer entity's WebID"@en.
mshape:CddDecisionRecordShape sh:property _:n3-530.
_:n3-531 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:CddDecisionRecordShape sh:property _:n3-531.
_:n3-532 sh:path mort:cddCheckDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:CddDecisionRecordShape sh:property _:n3-532.
_:n3-533 sh:path mort:cddDecisionStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-534 rdf:first mort:CddDecisionStatus-Declined;
    rdf:rest _:n3-535.
_:n3-535 rdf:first mort:CddDecisionStatus-Opened;
    rdf:rest _:n3-536.
_:n3-536 rdf:first mort:CddDecisionStatus-PendingReview;
    rdf:rest rdf:nil.
_:n3-533 sh:in _:n3-534.
mshape:CddDecisionRecordShape sh:property _:n3-533.
_:n3-537 sh:path mort:checkedCredential;
    sh:minCount 1;
    sh:nodeKind sh:IRI.
mshape:CddDecisionRecordShape sh:property _:n3-537.
_:n3-538 sh:path mort:controlPerson;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:CddDecisionRecordShape sh:property _:n3-538.
_:n3-539 sh:path mort:identifiedBeneficialOwner;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:CddDecisionRecordShape sh:property _:n3-539.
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
_:n3-540 sh:path rdf:type;
    sh:hasValue fibo-be-le-lei:LegalEntityIdentifier.
mshape:LegalEntityIdentifierShape sh:property _:n3-540.
_:n3-541 sh:path mort:isIllustrativeLei;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:boolean;
    sh:message "every LEI in the demo is a flagged illustrative value, never a real GLEIF-issued one"@en.
mshape:LegalEntityIdentifierShape sh:property _:n3-541.
_:n3-542 sh:path cmns-txt:hasTextValue;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^([0-9A-Z]{18}[0-9]{2})$";
    sh:message "an LEI is 20 characters (ISO 17442): 18 alphanumerics and two check digits"@en.
mshape:LegalEntityIdentifierShape sh:property _:n3-542.
_:n3-543 sh:path mort:isIllustrativeLei;
    sh:hasValue true;
    sh:message "every LEI in the demo is a flagged illustrative value, never a real GLEIF-issued one".
mshape:LegalEntityIdentifierShape sh:property _:n3-543.
mshape:EntityOwnershipShape a sh:NodeShape;
    sh:closed true.
_:n3-544 sh:path rdf:type;
    sh:hasValue fibo-be-oac-opty:EntityOwnership.
mshape:EntityOwnershipShape sh:property _:n3-544.
_:n3-545 sh:path mort:ownershipPercentageBps;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 0;
    sh:maxInclusive 10000.
mshape:EntityOwnershipShape sh:property _:n3-545.
_:n3-546 sh:path fibo-be-le-lei:hasOwnershipPercentage;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal;
    sh:minInclusive 0.0;
    sh:maxInclusive 100.0.
mshape:EntityOwnershipShape sh:property _:n3-546.
_:n3-547 sh:path fibo-be-oac-opty:hasOwningEntity;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:EntityOwnerShape.
mshape:EntityOwnershipShape sh:property _:n3-547.
mshape:EntityOwnerShape a sh:NodeShape;
    sh:closed true.
_:n3-548 sh:path rdf:type;
    sh:hasValue schema:Person.
mshape:EntityOwnerShape sh:property _:n3-548.
_:n3-549 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:EntityOwnerShape sh:property _:n3-549.
mshape:AuthorisedOfficerShape a sh:NodeShape;
    sh:closed true.
_:n3-550 sh:path rdf:type;
    sh:hasValue schema:Person.
mshape:AuthorisedOfficerShape sh:property _:n3-550.
_:n3-551 sh:path rdf:type;
    sh:hasValue fibo-be-oac-exec:CorporateOfficer.
mshape:AuthorisedOfficerShape sh:property _:n3-551.
_:n3-552 sh:path rdf:type;
    sh:hasValue fibo-be-oac-exec:Signatory.
mshape:AuthorisedOfficerShape sh:property _:n3-552.
_:n3-553 sh:path schema:jobTitle;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:AuthorisedOfficerShape sh:property _:n3-553.
_:n3-554 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:AuthorisedOfficerShape sh:property _:n3-554.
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
_:n3-555 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:OfficerAuthorisationCredentialShape sh:ignoredProperties _:n3-555.
_:n3-556 sh:path rdf:type;
    sh:hasValue mort:OfficerAuthorisationCredential.
mshape:OfficerAuthorisationCredentialShape sh:property _:n3-556.
_:n3-557 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:OfficerAuthorisationCredentialShape sh:property _:n3-557.
_:n3-558 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:OfficerAuthorisationCredentialShape sh:property _:n3-558.
_:n3-559 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:OfficerAuthorisationCredentialShape sh:property _:n3-559.
_:n3-560 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:OfficerAuthorisationSubjectShape.
mshape:OfficerAuthorisationCredentialShape sh:property _:n3-560.
_:n3-561 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:OfficerAuthorisationCredentialShape sh:property _:n3-561.
_:n3-562 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:OfficerAuthorisationCredentialShape sh:property _:n3-562.
_:n3-563 sh:path cred:validUntil;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:OfficerAuthorisationCredentialShape sh:property _:n3-563.
_:n3-564 sh:path cred:validFrom;
    sh:lessThan cred:validUntil.
mshape:OfficerAuthorisationCredentialShape sh:property _:n3-564.
mshape:OfficerAuthorisationSubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-565 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:OfficerAuthorisationSubjectShape sh:ignoredProperties _:n3-565.
_:n3-566 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:OfficerAuthorisationSubjectShape sh:property _:n3-566.
_:n3-567 sh:path fibo-be-oac-exec:hasCorporateOfficer;
    sh:minCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:AuthorisedOfficerShape.
mshape:OfficerAuthorisationSubjectShape sh:property _:n3-567.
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
_:n3-568 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:OrganisationalIdentityCredentialShape sh:ignoredProperties _:n3-568.
_:n3-569 sh:path rdf:type;
    sh:hasValue mort:OrganisationalIdentityCredential.
mshape:OrganisationalIdentityCredentialShape sh:property _:n3-569.
_:n3-570 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:OrganisationalIdentityCredentialShape sh:property _:n3-570.
_:n3-571 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:OrganisationalIdentityCredentialShape sh:property _:n3-571.
_:n3-572 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:OrganisationalIdentityCredentialShape sh:property _:n3-572.
_:n3-573 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:OrganisationalIdentitySubjectShape.
mshape:OrganisationalIdentityCredentialShape sh:property _:n3-573.
_:n3-574 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:OrganisationalIdentityCredentialShape sh:property _:n3-574.
_:n3-575 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:OrganisationalIdentityCredentialShape sh:property _:n3-575.
_:n3-576 sh:path cred:validUntil;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:OrganisationalIdentityCredentialShape sh:property _:n3-576.
_:n3-577 sh:path cred:validFrom;
    sh:lessThan cred:validUntil.
mshape:OrganisationalIdentityCredentialShape sh:property _:n3-577.
mshape:OrganisationalIdentitySubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-578 sh:path rdf:type;
    sh:hasValue schema:Organization.
mshape:OrganisationalIdentitySubjectShape sh:property _:n3-578.
_:n3-579 sh:path rdf:type;
    sh:hasValue fibo-be-le-lp:BusinessEntity.
mshape:OrganisationalIdentitySubjectShape sh:property _:n3-579.
_:n3-580 sh:path rdf:type;
    sh:hasValue fibo-be-le-lei:LEIRegisteredEntity.
mshape:OrganisationalIdentitySubjectShape sh:property _:n3-580.
_:n3-581 sh:path schema:address;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PostalAddressShape.
mshape:OrganisationalIdentitySubjectShape sh:property _:n3-581.
_:n3-582 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:OrganisationalIdentitySubjectShape sh:property _:n3-582.
_:n3-583 sh:path fibo-be-le-lei:hasLegalForm;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-584 rdf:first mort:EntityLegalForm-Corp;
    rdf:rest _:n3-585.
_:n3-585 rdf:first mort:EntityLegalForm-LLC;
    rdf:rest _:n3-586.
_:n3-586 rdf:first mort:EntityLegalForm-LLP;
    rdf:rest rdf:nil.
_:n3-583 sh:in _:n3-584.
mshape:OrganisationalIdentitySubjectShape sh:property _:n3-583.
_:n3-587 sh:path cmns-id:isIdentifiedBy;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:LegalEntityIdentifierShape.
mshape:OrganisationalIdentitySubjectShape sh:property _:n3-587.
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
_:n3-588 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:KycAttestationCredentialShape sh:ignoredProperties _:n3-588.
_:n3-589 sh:path rdf:type;
    sh:hasValue mort:KycAttestationCredential.
mshape:KycAttestationCredentialShape sh:property _:n3-589.
_:n3-590 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:KycAttestationCredentialShape sh:property _:n3-590.
_:n3-591 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:KycAttestationCredentialShape sh:property _:n3-591.
_:n3-592 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape;
    sh:message "a KYC attestation must carry a status entry so its issuer can withdraw it"@en.
mshape:KycAttestationCredentialShape sh:property _:n3-592.
_:n3-593 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:KycAttestationSubjectShape.
mshape:KycAttestationCredentialShape sh:property _:n3-593.
_:n3-594 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:KycAttestationCredentialShape sh:property _:n3-594.
_:n3-595 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:KycAttestationCredentialShape sh:property _:n3-595.
_:n3-596 sh:path cred:validUntil;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime;
    sh:message "a KYC attestation must say when it lapses"@en.
mshape:KycAttestationCredentialShape sh:property _:n3-596.
_:n3-597 sh:path cred:validFrom;
    sh:lessThan cred:validUntil.
mshape:KycAttestationCredentialShape sh:property _:n3-597.
mshape:KycAttestationSubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-598 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:KycAttestationSubjectShape sh:ignoredProperties _:n3-598.
_:n3-599 sh:path schema:address;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PostalAddressShape.
mshape:KycAttestationSubjectShape sh:property _:n3-599.
_:n3-600 sh:path schema:birthDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:KycAttestationSubjectShape sh:property _:n3-600.
_:n3-601 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:KycAttestationSubjectShape sh:property _:n3-601.
_:n3-602 sh:path mort:identityCheck;
    sh:minCount 1;
    sh:maxCount 8;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:IdentityCheckShape;
    sh:message "a KYC attestation names at least one check it ran"@en.
mshape:KycAttestationSubjectShape sh:property _:n3-602.
mshape:IdentityCheckShape a sh:NodeShape;
    sh:closed true.
_:n3-603 sh:path rdf:type;
    sh:hasValue mort:IdentityCheck.
mshape:IdentityCheckShape sh:property _:n3-603.
_:n3-604 sh:path dcterms:date;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:IdentityCheckShape sh:property _:n3-604.
_:n3-605 sh:path schema:description;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1;
    sh:maxLength 200.
mshape:IdentityCheckShape sh:property _:n3-605.
_:n3-606 sh:path mort:checkMethod;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-607 rdf:first mort:IdentityCheckMethod-Documentary;
    rdf:rest _:n3-608.
_:n3-608 rdf:first mort:IdentityCheckMethod-GovernmentList;
    rdf:rest _:n3-609.
_:n3-609 rdf:first mort:IdentityCheckMethod-NonDocumentary;
    rdf:rest rdf:nil.
_:n3-606 sh:in _:n3-607.
mshape:IdentityCheckShape sh:property _:n3-606.
_:n3-610 sh:path mort:checkedAttribute;
    sh:minCount 1;
    sh:maxCount 4;
    sh:nodeKind sh:IRI.
mshape:IdentityCheckShape sh:property _:n3-610.
_:n3-611 sh:path rdf:type;
    sh:minCount 1;
    sh:maxCount 1;
    sh:hasValue mort:IdentityCheck.
mshape:IdentityCheckShape sh:property _:n3-611.
_:n3-612 sh:path mort:checkedAttribute.
_:n3-613 rdf:first schema:name;
    rdf:rest _:n3-614.
_:n3-614 rdf:first schema:birthDate;
    rdf:rest _:n3-615.
_:n3-615 rdf:first schema:address;
    rdf:rest _:n3-616.
_:n3-616 rdf:first mort:taxIdLast4;
    rdf:rest rdf:nil.
_:n3-612 sh:in _:n3-613.
mshape:IdentityCheckShape sh:property _:n3-612.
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
_:n3-617 rdf:first _:n3-618.
_:n3-619 sh:path dcterms:type;
    sh:hasValue fibo-loan-reln-org:MortgageLoanPurpose-LoanRefinancing.
_:n3-618 sh:property _:n3-619.
_:n3-620 sh:path dcterms:type.
_:n3-622 rdf:first fibo-loan-reln-org:CashOutStatus-CashOut;
    rdf:rest _:n3-623.
_:n3-623 rdf:first fibo-loan-reln-org:CashOutStatus-LimitedCashOut;
    rdf:rest _:n3-624.
_:n3-624 rdf:first fibo-loan-reln-org:CashOutStatus-NoCashOut;
    rdf:rest rdf:nil.
_:n3-621 sh:in _:n3-622.
_:n3-620 sh:qualifiedValueShape _:n3-621;
    sh:qualifiedMinCount 1;
    sh:qualifiedMaxCount 1.
_:n3-618 sh:property _:n3-620.
_:n3-617 rdf:rest _:n3-625.
_:n3-625 rdf:first _:n3-626.
_:n3-627 sh:path dcterms:type.
_:n3-629 rdf:first fibo-loan-reln-org:CashOutStatus-CashOut;
    rdf:rest _:n3-630.
_:n3-630 rdf:first fibo-loan-reln-org:CashOutStatus-LimitedCashOut;
    rdf:rest _:n3-631.
_:n3-631 rdf:first fibo-loan-reln-org:CashOutStatus-NoCashOut;
    rdf:rest rdf:nil.
_:n3-628 sh:in _:n3-629.
_:n3-627 sh:qualifiedValueShape _:n3-628;
    sh:qualifiedMaxCount 0.
_:n3-626 sh:property _:n3-627.
_:n3-633 sh:path dcterms:type;
    sh:hasValue fibo-loan-reln-org:MortgageLoanPurpose-LoanRefinancing.
_:n3-632 sh:property _:n3-633.
_:n3-626 sh:not _:n3-632.
_:n3-625 rdf:rest rdf:nil.
mshape:LoanApplicationShape sh:or _:n3-617.
_:n3-634 sh:path rdf:type;
    sh:hasValue fibo-loan-ln-app:LoanApplication.
mshape:LoanApplicationShape sh:property _:n3-634.
_:n3-635 sh:path dcterms:created;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:LoanApplicationShape sh:property _:n3-635.
_:n3-636 sh:path dcterms:type;
    sh:minCount 3;
    sh:maxCount 4;
    sh:nodeKind sh:IRI.
_:n3-637 rdf:first fibo-loan-reln-org:AmortizationType-adjustableRate;
    rdf:rest _:n3-638.
_:n3-638 rdf:first fibo-loan-reln-org:AmortizationType-fixedRate;
    rdf:rest _:n3-639.
_:n3-639 rdf:first fibo-loan-reln-org:AmortizationType-graduatedPayment;
    rdf:rest _:n3-640.
_:n3-640 rdf:first fibo-loan-reln-org:AmortizationType-graduatedPaymentAdjustable;
    rdf:rest _:n3-641.
_:n3-641 rdf:first fibo-loan-reln-org:AmortizationType-growingEquity;
    rdf:rest _:n3-642.
_:n3-642 rdf:first fibo-loan-reln-org:AmortizationType-rateImprovement;
    rdf:rest _:n3-643.
_:n3-643 rdf:first fibo-loan-reln-org:AmortizationType-step;
    rdf:rest _:n3-644.
_:n3-644 rdf:first fibo-loan-reln-org:CashOutStatus-CashOut;
    rdf:rest _:n3-645.
_:n3-645 rdf:first fibo-loan-reln-org:CashOutStatus-LimitedCashOut;
    rdf:rest _:n3-646.
_:n3-646 rdf:first fibo-loan-reln-org:CashOutStatus-NoCashOut;
    rdf:rest _:n3-647.
_:n3-647 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-BusinessOrCommercial;
    rdf:rest _:n3-648.
_:n3-648 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-DwellingConstruction;
    rdf:rest _:n3-649.
_:n3-649 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-HomeImprovement;
    rdf:rest _:n3-650.
_:n3-650 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-LoanRefinancing;
    rdf:rest _:n3-651.
_:n3-651 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-MortgageModification;
    rdf:rest _:n3-652.
_:n3-652 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-RealPropertyPurchase;
    rdf:rest _:n3-653.
_:n3-653 rdf:first fibo-loan-reln-org:PropertyUsage-investment;
    rdf:rest _:n3-654.
_:n3-654 rdf:first fibo-loan-reln-org:PropertyUsage-primaryResidence;
    rdf:rest _:n3-655.
_:n3-655 rdf:first fibo-loan-reln-org:PropertyUsage-secondHome;
    rdf:rest rdf:nil.
_:n3-636 sh:in _:n3-637;
    sh:message "dcterms:type values must be URLA-aligned FIBO named individuals"@en.
mshape:LoanApplicationShape sh:property _:n3-636.
_:n3-656 sh:path mort:loanTermMonths;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 12;
    sh:maxInclusive 480.
mshape:LoanApplicationShape sh:property _:n3-656.
_:n3-657 sh:path mort:subjectProperty;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PropertyShape.
mshape:LoanApplicationShape sh:property _:n3-657.
_:n3-658 sh:path fibo-fnd-arr-rep:isSubmittedBy;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:LoanApplicationShape sh:property _:n3-658.
_:n3-659 sh:path fibo-loan-ln-app:hasRequestedAmount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:LoanApplicationShape sh:property _:n3-659.
_:n3-660 sh:path dcterms:type.
_:n3-662 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-BusinessOrCommercial;
    rdf:rest _:n3-663.
_:n3-663 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-DwellingConstruction;
    rdf:rest _:n3-664.
_:n3-664 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-HomeImprovement;
    rdf:rest _:n3-665.
_:n3-665 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-LoanRefinancing;
    rdf:rest _:n3-666.
_:n3-666 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-MortgageModification;
    rdf:rest _:n3-667.
_:n3-667 rdf:first fibo-loan-reln-org:MortgageLoanPurpose-RealPropertyPurchase;
    rdf:rest rdf:nil.
_:n3-661 sh:in _:n3-662.
_:n3-660 sh:qualifiedValueShape _:n3-661;
    sh:qualifiedMinCount 1;
    sh:qualifiedMaxCount 1;
    sh:message "exactly one FIBO MortgageLoanPurpose individual is required".
mshape:LoanApplicationShape sh:property _:n3-660.
_:n3-668 sh:path dcterms:type.
_:n3-670 rdf:first fibo-loan-reln-org:PropertyUsage-investment;
    rdf:rest _:n3-671.
_:n3-671 rdf:first fibo-loan-reln-org:PropertyUsage-primaryResidence;
    rdf:rest _:n3-672.
_:n3-672 rdf:first fibo-loan-reln-org:PropertyUsage-secondHome;
    rdf:rest rdf:nil.
_:n3-669 sh:in _:n3-670.
_:n3-668 sh:qualifiedValueShape _:n3-669;
    sh:qualifiedMinCount 1;
    sh:qualifiedMaxCount 1;
    sh:message "exactly one FIBO PropertyUsage individual is required".
mshape:LoanApplicationShape sh:property _:n3-668.
_:n3-673 sh:path dcterms:type.
_:n3-675 rdf:first fibo-loan-reln-org:AmortizationType-adjustableRate;
    rdf:rest _:n3-676.
_:n3-676 rdf:first fibo-loan-reln-org:AmortizationType-fixedRate;
    rdf:rest _:n3-677.
_:n3-677 rdf:first fibo-loan-reln-org:AmortizationType-graduatedPayment;
    rdf:rest _:n3-678.
_:n3-678 rdf:first fibo-loan-reln-org:AmortizationType-graduatedPaymentAdjustable;
    rdf:rest _:n3-679.
_:n3-679 rdf:first fibo-loan-reln-org:AmortizationType-growingEquity;
    rdf:rest _:n3-680.
_:n3-680 rdf:first fibo-loan-reln-org:AmortizationType-rateImprovement;
    rdf:rest _:n3-681.
_:n3-681 rdf:first fibo-loan-reln-org:AmortizationType-step;
    rdf:rest rdf:nil.
_:n3-674 sh:in _:n3-675.
_:n3-673 sh:qualifiedValueShape _:n3-674;
    sh:qualifiedMinCount 1;
    sh:qualifiedMaxCount 1;
    sh:message "exactly one FIBO AmortizationType individual is required".
mshape:LoanApplicationShape sh:property _:n3-673.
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
_:n3-682 sh:path rdf:type;
    sh:hasValue mort:LoanEstimate.
mshape:LoanEstimateShape sh:property _:n3-682.
_:n3-683 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:LoanEstimateShape sh:property _:n3-683.
_:n3-684 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:LoanEstimateShape sh:property _:n3-684.
_:n3-685 sh:path schema:expires;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:LoanEstimateShape sh:property _:n3-685.
_:n3-686 sh:path schema:interestRate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal;
    sh:minInclusive 0.0;
    sh:maxInclusive 25.0;
    sh:message "interestRate is the note rate in percent (e.g. 6.5)"@en.
mshape:LoanEstimateShape sh:property _:n3-686.
_:n3-687 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:LoanEstimateShape sh:property _:n3-687.
_:n3-688 sh:path mort:annualPercentageRate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal;
    sh:minInclusive 0.0;
    sh:maxInclusive 40.0.
mshape:LoanEstimateShape sh:property _:n3-688.
_:n3-689 sh:path mort:applicationDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:LoanEstimateShape sh:property _:n3-689.
_:n3-690 sh:path mort:cashToClose;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:LoanEstimateShape sh:property _:n3-690.
_:n3-691 sh:path mort:estimatedTotalMonthlyPayment;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:LoanEstimateShape sh:property _:n3-691.
_:n3-692 sh:path mort:intentToProceedDate;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:LoanEstimateShape sh:property _:n3-692.
_:n3-693 sh:path mort:loanNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:LoanEstimateShape sh:property _:n3-693.
_:n3-694 sh:path mort:loanTermMonths;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 12;
    sh:maxInclusive 480.
mshape:LoanEstimateShape sh:property _:n3-694.
_:n3-695 sh:path mort:monthlyPrincipalAndInterest;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:LoanEstimateShape sh:property _:n3-695.
_:n3-696 sh:path mort:subjectProperty;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PropertyShape.
mshape:LoanEstimateShape sh:property _:n3-696.
_:n3-697 sh:path fibo-fbc-dae-dbt:hasBorrower;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:LoanEstimateShape sh:property _:n3-697.
_:n3-698 sh:path fibo-loan-ln-ln:hasPrincipalAmount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:LoanEstimateShape sh:property _:n3-698.
_:n3-699 sh:path fibo-loan-ln-ln:hasTotalClosingCosts;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:LoanEstimateShape sh:property _:n3-699.
_:n3-700 sh:path mort:applicationDate;
    sh:lessThan schema:expires.
mshape:LoanEstimateShape sh:property _:n3-700.
`,
  "medication-dispense": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix fhir: <http://hl7.org/fhir/>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.

mshape:MedicationDispenseShape a sh:NodeShape;
    sh:targetClass fhir:MedicationDispense;
    sh:closed true.
_:n3-701 sh:path rdf:type.
_:n3-702 rdf:first fhir:MedicationDispense;
    rdf:rest rdf:nil.
_:n3-701 sh:in _:n3-702.
mshape:MedicationDispenseShape sh:property _:n3-701.
_:n3-703 sh:path fhir:nodeRole;
    sh:maxCount 1.
_:n3-704 rdf:first fhir:treeRoot;
    rdf:rest rdf:nil.
_:n3-703 sh:in _:n3-704.
mshape:MedicationDispenseShape sh:property _:n3-703.
_:n3-705 sh:path fhir:id;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirIdShape.
mshape:MedicationDispenseShape sh:property _:n3-705.
_:n3-706 sh:path fhir:status;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:MedicationDispenseShape sh:property _:n3-706.
_:n3-708 rdf:first fhir:status;
    rdf:rest _:n3-709.
_:n3-709 rdf:first fhir:v;
    rdf:rest rdf:nil.
_:n3-707 sh:path _:n3-708.
_:n3-710 rdf:first "completed";
    rdf:rest _:n3-711.
_:n3-711 rdf:first "in-progress";
    rdf:rest _:n3-712.
_:n3-712 rdf:first "declined";
    rdf:rest rdf:nil.
_:n3-707 sh:in _:n3-710.
mshape:MedicationDispenseShape sh:property _:n3-707.
_:n3-713 sh:path fhir:medication;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirMedicineShape.
mshape:MedicationDispenseShape sh:property _:n3-713.
_:n3-714 sh:path fhir:subject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:MedicationDispenseShape sh:property _:n3-714.
_:n3-715 sh:path fhir:performer;
    sh:minCount 1;
    sh:maxCount 1.
mshape:MedicationDispenseShape sh:property _:n3-715.
_:n3-717 rdf:first fhir:performer;
    rdf:rest _:n3-718.
_:n3-718 rdf:first _:n3-719.
_:n3-719 sh:zeroOrMorePath rdf:rest.
_:n3-718 rdf:rest _:n3-720.
_:n3-720 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-716 sh:path _:n3-717;
    sh:minCount 1;
    sh:node mshape:DispensePerformerShape.
mshape:MedicationDispenseShape sh:property _:n3-716.
_:n3-721 sh:path fhir:authorizingPrescription;
    sh:maxCount 1.
mshape:MedicationDispenseShape sh:property _:n3-721.
_:n3-723 rdf:first fhir:authorizingPrescription;
    rdf:rest _:n3-724.
_:n3-724 rdf:first _:n3-725.
_:n3-725 sh:zeroOrMorePath rdf:rest.
_:n3-724 rdf:rest _:n3-726.
_:n3-726 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-722 sh:path _:n3-723;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:MedicationDispenseShape sh:property _:n3-722.
_:n3-727 sh:path fhir:quantity;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirQuantityShape.
mshape:MedicationDispenseShape sh:property _:n3-727.
_:n3-728 sh:path fhir:whenHandedOver;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirDateTimeShape.
mshape:MedicationDispenseShape sh:property _:n3-728.
_:n3-729 sh:path fhir:dosageInstruction;
    sh:maxCount 1.
mshape:MedicationDispenseShape sh:property _:n3-729.
_:n3-731 rdf:first fhir:dosageInstruction;
    rdf:rest _:n3-732.
_:n3-732 rdf:first _:n3-733.
_:n3-733 sh:zeroOrMorePath rdf:rest.
_:n3-732 rdf:rest _:n3-734.
_:n3-734 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-730 sh:path _:n3-731;
    sh:node mshape:FhirDosageShape.
mshape:MedicationDispenseShape sh:property _:n3-730.
mshape:DispensePerformerShape a sh:NodeShape;
    sh:closed true.
_:n3-735 sh:path fhir:actor;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:DispensePerformerShape sh:property _:n3-735.
`,
  "medication-request": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix fhir: <http://hl7.org/fhir/>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.

mshape:MedicationRequestShape a sh:NodeShape;
    sh:targetClass fhir:MedicationRequest;
    sh:closed true.
_:n3-736 sh:path rdf:type.
_:n3-737 rdf:first fhir:MedicationRequest;
    rdf:rest rdf:nil.
_:n3-736 sh:in _:n3-737.
mshape:MedicationRequestShape sh:property _:n3-736.
_:n3-738 sh:path fhir:nodeRole;
    sh:maxCount 1.
_:n3-739 rdf:first fhir:treeRoot;
    rdf:rest rdf:nil.
_:n3-738 sh:in _:n3-739.
mshape:MedicationRequestShape sh:property _:n3-738.
_:n3-740 sh:path fhir:id;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirIdShape.
mshape:MedicationRequestShape sh:property _:n3-740.
_:n3-741 sh:path fhir:status;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:MedicationRequestShape sh:property _:n3-741.
_:n3-743 rdf:first fhir:status;
    rdf:rest _:n3-744.
_:n3-744 rdf:first fhir:v;
    rdf:rest rdf:nil.
_:n3-742 sh:path _:n3-743.
_:n3-745 rdf:first "active";
    rdf:rest _:n3-746.
_:n3-746 rdf:first "on-hold";
    rdf:rest _:n3-747.
_:n3-747 rdf:first "ended";
    rdf:rest _:n3-748.
_:n3-748 rdf:first "stopped";
    rdf:rest _:n3-749.
_:n3-749 rdf:first "completed";
    rdf:rest _:n3-750.
_:n3-750 rdf:first "cancelled";
    rdf:rest _:n3-751.
_:n3-751 rdf:first "entered-in-error";
    rdf:rest _:n3-752.
_:n3-752 rdf:first "draft";
    rdf:rest _:n3-753.
_:n3-753 rdf:first "unknown";
    rdf:rest rdf:nil.
_:n3-742 sh:in _:n3-745.
mshape:MedicationRequestShape sh:property _:n3-742.
_:n3-754 sh:path fhir:intent;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:MedicationRequestShape sh:property _:n3-754.
_:n3-756 rdf:first fhir:intent;
    rdf:rest _:n3-757.
_:n3-757 rdf:first fhir:v;
    rdf:rest rdf:nil.
_:n3-755 sh:path _:n3-756.
_:n3-758 rdf:first "order";
    rdf:rest _:n3-759.
_:n3-759 rdf:first "plan";
    rdf:rest _:n3-760.
_:n3-760 rdf:first "proposal";
    rdf:rest rdf:nil.
_:n3-755 sh:in _:n3-758.
mshape:MedicationRequestShape sh:property _:n3-755.
_:n3-761 sh:path fhir:medication;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirMedicineShape.
mshape:MedicationRequestShape sh:property _:n3-761.
_:n3-762 sh:path fhir:subject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:MedicationRequestShape sh:property _:n3-762.
_:n3-763 sh:path fhir:authoredOn;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirDateTimeShape.
mshape:MedicationRequestShape sh:property _:n3-763.
_:n3-764 sh:path fhir:requester;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:MedicationRequestShape sh:property _:n3-764.
_:n3-765 sh:path fhir:dosageInstruction;
    sh:minCount 1;
    sh:maxCount 1.
mshape:MedicationRequestShape sh:property _:n3-765.
_:n3-767 rdf:first fhir:dosageInstruction;
    rdf:rest _:n3-768.
_:n3-768 rdf:first _:n3-769.
_:n3-769 sh:zeroOrMorePath rdf:rest.
_:n3-768 rdf:rest _:n3-770.
_:n3-770 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-766 sh:path _:n3-767;
    sh:minCount 1;
    sh:node mshape:FhirDosageShape.
mshape:MedicationRequestShape sh:property _:n3-766.
`,
  "medication-statement": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix fhir: <http://hl7.org/fhir/>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.

mshape:MedicationStatementShape a sh:NodeShape;
    sh:targetClass fhir:MedicationStatement;
    sh:closed true.
_:n3-771 sh:path rdf:type.
_:n3-772 rdf:first fhir:MedicationStatement;
    rdf:rest rdf:nil.
_:n3-771 sh:in _:n3-772.
mshape:MedicationStatementShape sh:property _:n3-771.
_:n3-773 sh:path fhir:nodeRole;
    sh:maxCount 1.
_:n3-774 rdf:first fhir:treeRoot;
    rdf:rest rdf:nil.
_:n3-773 sh:in _:n3-774.
mshape:MedicationStatementShape sh:property _:n3-773.
_:n3-775 sh:path fhir:id;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirIdShape.
mshape:MedicationStatementShape sh:property _:n3-775.
_:n3-777 rdf:first fhir:status;
    rdf:rest _:n3-778.
_:n3-778 rdf:first fhir:v;
    rdf:rest rdf:nil.
_:n3-776 sh:path _:n3-777;
    sh:minCount 1;
    sh:maxCount 1.
_:n3-779 rdf:first "recorded";
    rdf:rest _:n3-780.
_:n3-780 rdf:first "entered-in-error";
    rdf:rest _:n3-781.
_:n3-781 rdf:first "draft";
    rdf:rest rdf:nil.
_:n3-776 sh:in _:n3-779.
mshape:MedicationStatementShape sh:property _:n3-776.
_:n3-782 sh:path fhir:status;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:MedicationStatementShape sh:property _:n3-782.
_:n3-783 sh:path fhir:medication;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirMedicineShape.
mshape:MedicationStatementShape sh:property _:n3-783.
_:n3-784 sh:path fhir:subject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:MedicationStatementShape sh:property _:n3-784.
_:n3-785 sh:path fhir:dateAsserted;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirDateTimeShape.
mshape:MedicationStatementShape sh:property _:n3-785.
_:n3-786 sh:path fhir:dosage;
    sh:minCount 1;
    sh:maxCount 1.
mshape:MedicationStatementShape sh:property _:n3-786.
_:n3-788 rdf:first fhir:dosage;
    rdf:rest _:n3-789.
_:n3-789 rdf:first _:n3-790.
_:n3-790 sh:zeroOrMorePath rdf:rest.
_:n3-789 rdf:rest _:n3-791.
_:n3-791 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-787 sh:path _:n3-788;
    sh:minCount 1;
    sh:node mshape:FhirDosageShape.
mshape:MedicationStatementShape sh:property _:n3-787.
_:n3-792 sh:path fhir:adherence;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:MedicationAdherenceShape.
mshape:MedicationStatementShape sh:property _:n3-792.
mshape:MedicationAdherenceShape a sh:NodeShape;
    sh:closed true.
_:n3-793 sh:path fhir:code;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirCodeableConceptShape.
mshape:MedicationAdherenceShape sh:property _:n3-793.
_:n3-795 rdf:first fhir:code;
    rdf:rest _:n3-796.
_:n3-796 rdf:first fhir:coding;
    rdf:rest _:n3-797.
_:n3-797 rdf:first _:n3-798.
_:n3-798 sh:zeroOrMorePath rdf:rest.
_:n3-797 rdf:rest _:n3-799.
_:n3-799 rdf:first rdf:first;
    rdf:rest _:n3-800.
_:n3-800 rdf:first fhir:code;
    rdf:rest _:n3-801.
_:n3-801 rdf:first fhir:v;
    rdf:rest rdf:nil.
_:n3-794 sh:path _:n3-795;
    sh:minCount 1.
_:n3-802 rdf:first "taking-as-directed";
    rdf:rest _:n3-803.
_:n3-803 rdf:first "stopped-as-directed";
    rdf:rest rdf:nil.
_:n3-794 sh:in _:n3-802.
mshape:MedicationAdherenceShape sh:property _:n3-794.
_:n3-804 sh:path fhir:reason;
    sh:maxCount 1;
    sh:node mshape:FhirCodeableConceptShape.
mshape:MedicationAdherenceShape sh:property _:n3-804.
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
_:n3-805 sh:path rdf:type;
    sh:hasValue mort:MotorIncidentReport.
mshape:MotorIncidentReportShape sh:property _:n3-805.
_:n3-806 sh:path dcterms:created;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:MotorIncidentReportShape sh:property _:n3-806.
_:n3-807 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:MotorIncidentReportShape sh:property _:n3-807.
_:n3-808 sh:path schema:description;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:MotorIncidentReportShape sh:property _:n3-808.
_:n3-809 sh:path schema:identifier;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:MotorIncidentReportShape sh:property _:n3-809.
_:n3-810 sh:path schema:image;
    sh:minCount 1;
    sh:nodeKind sh:IRI.
mshape:MotorIncidentReportShape sh:property _:n3-810.
_:n3-811 sh:path schema:location;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:MotorIncidentReportShape sh:property _:n3-811.
_:n3-812 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:MotorIncidentReportShape sh:property _:n3-812.
_:n3-813 sh:path mort:occurredAt;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:MotorIncidentReportShape sh:property _:n3-813.
_:n3-814 sh:path mort:otherParty;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:MotorIncidentReportShape sh:property _:n3-814.
_:n3-815 sh:path mort:vehicle;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:VehicleShape.
mshape:MotorIncidentReportShape sh:property _:n3-815.
_:n3-816 sh:path mort:occurredAt;
    sh:lessThanOrEquals dcterms:created.
mshape:MotorIncidentReportShape sh:property _:n3-816.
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
_:n3-817 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:MotorPolicyCredentialShape sh:ignoredProperties _:n3-817.
_:n3-818 sh:path rdf:type;
    sh:hasValue mort:MotorPolicyCredential.
mshape:MotorPolicyCredentialShape sh:property _:n3-818.
_:n3-819 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:MotorPolicyCredentialShape sh:property _:n3-819.
_:n3-820 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:MotorPolicyCredentialShape sh:property _:n3-820.
_:n3-821 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:MotorPolicyCredentialShape sh:property _:n3-821.
_:n3-822 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:MotorPolicySubjectShape.
mshape:MotorPolicyCredentialShape sh:property _:n3-822.
_:n3-823 sh:path cred:evidence;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI.
mshape:MotorPolicyCredentialShape sh:property _:n3-823.
_:n3-824 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:MotorPolicyCredentialShape sh:property _:n3-824.
_:n3-825 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:MotorPolicyCredentialShape sh:property _:n3-825.
_:n3-826 sh:path cred:validUntil;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:MotorPolicyCredentialShape sh:property _:n3-826.
_:n3-827 sh:path cred:validFrom;
    sh:lessThan cred:validUntil.
mshape:MotorPolicyCredentialShape sh:property _:n3-827.
mshape:MotorPolicySubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-828 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:MotorPolicySubjectShape sh:ignoredProperties _:n3-828.
_:n3-829 sh:path schema:identifier;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:MotorPolicySubjectShape sh:property _:n3-829.
_:n3-830 sh:path schema:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:MotorPolicySubjectShape sh:property _:n3-830.
_:n3-831 sh:path schema:validThrough;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:MotorPolicySubjectShape sh:property _:n3-831.
_:n3-832 sh:path mort:coverage;
    sh:minCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:MotorPolicySubjectShape sh:property _:n3-832.
_:n3-833 sh:path mort:deductible;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:MotorPolicySubjectShape sh:property _:n3-833.
_:n3-834 sh:path mort:vehicle;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:VehicleShape.
mshape:MotorPolicySubjectShape sh:property _:n3-834.
_:n3-835 sh:path schema:validFrom;
    sh:lessThan schema:validThrough.
mshape:MotorPolicySubjectShape sh:property _:n3-835.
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
_:n3-836 sh:path rdf:type;
    sh:hasValue odrl:Agreement.
mshape:OdrlPolicyShape sh:property _:n3-836.
_:n3-837 sh:path dcterms:description;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:OdrlPolicyShape sh:property _:n3-837.
_:n3-838 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:OdrlPolicyShape sh:property _:n3-838.
_:n3-839 sh:path dcterms:source;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:OdrlPolicyShape sh:property _:n3-839.
_:n3-840 sh:path odrl:assignee;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:OdrlPolicyShape sh:property _:n3-840.
_:n3-841 sh:path odrl:assigner;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:OdrlPolicyShape sh:property _:n3-841.
_:n3-842 sh:path odrl:permission;
    sh:minCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PermissionShape.
mshape:OdrlPolicyShape sh:property _:n3-842.
_:n3-843 sh:path schema:identifier;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:OdrlPolicyShape sh:property _:n3-843.
_:n3-844 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:OdrlPolicyShape sh:property _:n3-844.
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
_:n3-845 sh:path rdf:type;
    sh:hasValue mort:OtherPartyDetails.
mshape:OtherPartyDetailsShape sh:property _:n3-845.
_:n3-846 sh:path dcterms:created;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:OtherPartyDetailsShape sh:property _:n3-846.
_:n3-847 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:OtherPartyDetailsShape sh:property _:n3-847.
_:n3-848 sh:path schema:identifier;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:OtherPartyDetailsShape sh:property _:n3-848.
_:n3-849 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:OtherPartyDetailsShape sh:property _:n3-849.
_:n3-850 sh:path schema:telephone;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^(\\\\([0-9]{3}\\\\) 555-01[0-9]{2})$".
mshape:OtherPartyDetailsShape sh:property _:n3-850.
_:n3-851 sh:path mort:insurerName;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:OtherPartyDetailsShape sh:property _:n3-851.
_:n3-852 sh:path mort:vehicle;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:VehicleShape.
mshape:OtherPartyDetailsShape sh:property _:n3-852.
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
_:n3-853 sh:path rdf:type;
    sh:hasValue mort:PaymentMandate.
mshape:PaymentMandateShape sh:property _:n3-853.
_:n3-854 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:PaymentMandateShape sh:property _:n3-854.
_:n3-855 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:PaymentMandateShape sh:property _:n3-855.
_:n3-856 sh:path schema:amount;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:PaymentMandateShape sh:property _:n3-856.
_:n3-857 sh:path schema:provider;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:OrganizationShape.
mshape:PaymentMandateShape sh:property _:n3-857.
_:n3-858 sh:path mort:accountLast4;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^([0-9]{4})$".
mshape:PaymentMandateShape sh:property _:n3-858.
_:n3-859 sh:path mort:debitDayOfMonth;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 1;
    sh:maxInclusive 28.
mshape:PaymentMandateShape sh:property _:n3-859.
_:n3-860 sh:path mort:loanNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:PaymentMandateShape sh:property _:n3-860.
_:n3-861 sh:path mort:payee;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:PaymentMandateShape sh:property _:n3-861.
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
_:n3-862 sh:path rdf:type;
    sh:hasValue mort:PayoutInstruction.
mshape:PayoutInstructionShape sh:property _:n3-862.
_:n3-863 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:PayoutInstructionShape sh:property _:n3-863.
_:n3-864 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:PayoutInstructionShape sh:property _:n3-864.
_:n3-865 sh:path schema:amount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:PayoutInstructionShape sh:property _:n3-865.
_:n3-866 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:PayoutInstructionShape sh:property _:n3-866.
_:n3-867 sh:path schema:provider;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:OrganizationShape.
mshape:PayoutInstructionShape sh:property _:n3-867.
_:n3-868 sh:path mort:accountLast4;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^([0-9]{4})$";
    sh:message "accountLast4 must be exactly four digits; the full card number never enters the pod"@en.
mshape:PayoutInstructionShape sh:property _:n3-868.
_:n3-869 sh:path mort:loanNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:PayoutInstructionShape sh:property _:n3-869.
_:n3-870 sh:path mort:paymentRail;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-871 rdf:first mort:PaymentRail-PushToCard;
    rdf:rest rdf:nil.
_:n3-870 sh:in _:n3-871.
mshape:PayoutInstructionShape sh:property _:n3-870.
`,
  "provenance-record": `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix fhir: <http://hl7.org/fhir/>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.

mshape:ProvenanceRecordShape a sh:NodeShape;
    sh:targetClass fhir:Provenance;
    sh:closed true.
_:n3-872 sh:path rdf:type.
_:n3-873 rdf:first fhir:Provenance;
    rdf:rest rdf:nil.
_:n3-872 sh:in _:n3-873.
mshape:ProvenanceRecordShape sh:property _:n3-872.
_:n3-874 sh:path fhir:nodeRole;
    sh:maxCount 1.
_:n3-875 rdf:first fhir:treeRoot;
    rdf:rest rdf:nil.
_:n3-874 sh:in _:n3-875.
mshape:ProvenanceRecordShape sh:property _:n3-874.
_:n3-876 sh:path fhir:id;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirIdShape.
mshape:ProvenanceRecordShape sh:property _:n3-876.
_:n3-877 sh:path fhir:target;
    sh:minCount 1;
    sh:maxCount 1.
mshape:ProvenanceRecordShape sh:property _:n3-877.
_:n3-879 rdf:first fhir:target;
    rdf:rest _:n3-880.
_:n3-880 rdf:first _:n3-881.
_:n3-881 sh:zeroOrMorePath rdf:rest.
_:n3-880 rdf:rest _:n3-882.
_:n3-882 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-878 sh:path _:n3-879;
    sh:minCount 1;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:ProvenanceRecordShape sh:property _:n3-878.
_:n3-883 sh:path fhir:recorded;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirDateTimeShape.
mshape:ProvenanceRecordShape sh:property _:n3-883.
_:n3-884 sh:path fhir:why;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirStringShape.
mshape:ProvenanceRecordShape sh:property _:n3-884.
_:n3-885 sh:path fhir:activity;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirCodeableConceptShape.
mshape:ProvenanceRecordShape sh:property _:n3-885.
_:n3-887 rdf:first fhir:activity;
    rdf:rest _:n3-888.
_:n3-888 rdf:first fhir:coding;
    rdf:rest _:n3-889.
_:n3-889 rdf:first _:n3-890.
_:n3-890 sh:zeroOrMorePath rdf:rest.
_:n3-889 rdf:rest _:n3-891.
_:n3-891 rdf:first rdf:first;
    rdf:rest _:n3-892.
_:n3-892 rdf:first fhir:code;
    rdf:rest _:n3-893.
_:n3-893 rdf:first fhir:v;
    rdf:rest rdf:nil.
_:n3-886 sh:path _:n3-887;
    sh:minCount 1.
_:n3-894 rdf:first "CREATE";
    rdf:rest _:n3-895.
_:n3-895 rdf:first "UPDATE";
    rdf:rest rdf:nil.
_:n3-886 sh:in _:n3-894.
mshape:ProvenanceRecordShape sh:property _:n3-886.
_:n3-896 sh:path fhir:patient;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:ProvenanceRecordShape sh:property _:n3-896.
_:n3-897 sh:path fhir:agent;
    sh:minCount 1;
    sh:maxCount 1.
mshape:ProvenanceRecordShape sh:property _:n3-897.
_:n3-899 rdf:first fhir:agent;
    rdf:rest _:n3-900.
_:n3-900 rdf:first _:n3-901.
_:n3-901 sh:zeroOrMorePath rdf:rest.
_:n3-900 rdf:rest _:n3-902.
_:n3-902 rdf:first rdf:first;
    rdf:rest rdf:nil.
_:n3-898 sh:path _:n3-899;
    sh:minCount 1;
    sh:node mshape:ProvenanceAgentShape.
mshape:ProvenanceRecordShape sh:property _:n3-898.
mshape:ProvenanceAgentShape a sh:NodeShape;
    sh:closed true.
_:n3-903 sh:path fhir:type;
    sh:maxCount 1;
    sh:node mshape:FhirCodeableConceptShape.
mshape:ProvenanceAgentShape sh:property _:n3-903.
_:n3-904 sh:path fhir:who;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirReferenceShape.
mshape:ProvenanceAgentShape sh:property _:n3-904.
_:n3-905 sh:path fhir:onBehalfOf;
    sh:minCount 1;
    sh:maxCount 1;
    sh:node mshape:FhirLinkedReferenceShape.
mshape:ProvenanceAgentShape sh:property _:n3-905.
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
_:n3-906 sh:path rdf:type;
    sh:hasValue mort:PurchaseAgreement.
mshape:PurchaseAgreementShape sh:property _:n3-906.
_:n3-907 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:PurchaseAgreementShape sh:property _:n3-907.
_:n3-908 sh:path schema:buyer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:PurchaseAgreementShape sh:property _:n3-908.
_:n3-909 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:PurchaseAgreementShape sh:property _:n3-909.
_:n3-910 sh:path schema:seller;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:NamedPartyShape.
mshape:PurchaseAgreementShape sh:property _:n3-910.
_:n3-911 sh:path mort:closingDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:PurchaseAgreementShape sh:property _:n3-911.
_:n3-912 sh:path mort:earnestMoneyDeposit;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:PurchaseAgreementShape sh:property _:n3-912.
_:n3-913 sh:path mort:purchasePrice;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:PurchaseAgreementShape sh:property _:n3-913.
_:n3-914 sh:path mort:subjectProperty;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PropertyShape.
mshape:PurchaseAgreementShape sh:property _:n3-914.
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
_:n3-915 sh:path rdf:type;
    sh:hasValue mort:RecordedInstrument.
mshape:RecordedInstrumentShape sh:property _:n3-915.
_:n3-916 sh:path dcterms:creator;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:RecordedInstrumentShape sh:property _:n3-916.
_:n3-917 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:RecordedInstrumentShape sh:property _:n3-917.
_:n3-918 sh:path mort:grantee;
    sh:minCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:RecordedInstrumentShape sh:property _:n3-918.
_:n3-919 sh:path mort:grantor;
    sh:minCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:RecordedInstrumentShape sh:property _:n3-919.
_:n3-920 sh:path mort:parcelNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:RecordedInstrumentShape sh:property _:n3-920.
_:n3-921 sh:path mort:recordedAt;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:RecordedInstrumentShape sh:property _:n3-921.
_:n3-922 sh:path mort:recordingReference;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:RecordedInstrumentShape sh:property _:n3-922.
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
_:n3-923 sh:path rdf:type;
    sh:hasValue mort:RecordingReceipt.
mshape:RecordingReceiptShape sh:property _:n3-923.
_:n3-924 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:RecordingReceiptShape sh:property _:n3-924.
_:n3-925 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:RecordingReceiptShape sh:property _:n3-925.
_:n3-926 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:RecordingReceiptShape sh:property _:n3-926.
_:n3-927 sh:path mort:recordedInstrument;
    sh:minCount 1;
    sh:nodeKind sh:IRI.
mshape:RecordingReceiptShape sh:property _:n3-927.
_:n3-928 sh:path mort:recordingReference;
    sh:minCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:RecordingReceiptShape sh:property _:n3-928.
_:n3-929 sh:path mort:subjectProperty;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PropertyShape.
mshape:RecordingReceiptShape sh:property _:n3-929.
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
_:n3-930 sh:path rdf:type;
    sh:hasValue mort:RepairEstimate.
mshape:RepairEstimateShape sh:property _:n3-930.
_:n3-931 sh:path dcterms:created;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:RepairEstimateShape sh:property _:n3-931.
_:n3-932 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:RepairEstimateShape sh:property _:n3-932.
_:n3-933 sh:path schema:about;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:RepairEstimateShape sh:property _:n3-933.
_:n3-934 sh:path schema:identifier;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:RepairEstimateShape sh:property _:n3-934.
_:n3-935 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:RepairEstimateShape sh:property _:n3-935.
_:n3-936 sh:path mort:lineItem;
    sh:minCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:LineItemShape.
mshape:RepairEstimateShape sh:property _:n3-936.
_:n3-937 sh:path mort:totalAmount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:RepairEstimateShape sh:property _:n3-937.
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
_:n3-938 sh:path rdf:type;
    sh:hasValue schema:Invoice.
mshape:RepairInvoiceShape sh:property _:n3-938.
_:n3-939 sh:path dcterms:created;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:RepairInvoiceShape sh:property _:n3-939.
_:n3-940 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:RepairInvoiceShape sh:property _:n3-940.
_:n3-941 sh:path schema:identifier;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:RepairInvoiceShape sh:property _:n3-941.
_:n3-942 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:RepairInvoiceShape sh:property _:n3-942.
_:n3-943 sh:path schema:referencesOrder;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:RepairInvoiceShape sh:property _:n3-943.
_:n3-944 sh:path schema:totalPaymentDue;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:RepairInvoiceShape sh:property _:n3-944.
_:n3-945 sh:path mort:lineItem;
    sh:minCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:LineItemShape.
mshape:RepairInvoiceShape sh:property _:n3-945.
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
_:n3-946 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:RepaymentHistoryCredentialShape sh:ignoredProperties _:n3-946.
_:n3-947 sh:path rdf:type;
    sh:hasValue mort:RepaymentHistoryCredential.
mshape:RepaymentHistoryCredentialShape sh:property _:n3-947.
_:n3-948 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:RepaymentHistoryCredentialShape sh:property _:n3-948.
_:n3-949 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:RepaymentHistoryCredentialShape sh:property _:n3-949.
_:n3-950 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:RepaymentHistoryCredentialShape sh:property _:n3-950.
_:n3-951 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:RepaymentHistorySubjectShape.
mshape:RepaymentHistoryCredentialShape sh:property _:n3-951.
_:n3-952 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:RepaymentHistoryCredentialShape sh:property _:n3-952.
_:n3-953 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:RepaymentHistoryCredentialShape sh:property _:n3-953.
_:n3-954 sh:path cred:validUntil;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:RepaymentHistoryCredentialShape sh:property _:n3-954.
_:n3-955 sh:path cred:validFrom;
    sh:lessThan cred:validUntil.
mshape:RepaymentHistoryCredentialShape sh:property _:n3-955.
mshape:RepaymentHistorySubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-956 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:RepaymentHistorySubjectShape sh:ignoredProperties _:n3-956.
_:n3-957 sh:path fibo-loan-ln-ln:hasPaymentHistory;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PaymentHistoryShape.
mshape:RepaymentHistorySubjectShape sh:property _:n3-957.
mshape:PaymentHistoryShape a sh:NodeShape;
    sh:closed true.
_:n3-958 sh:path rdf:type;
    sh:hasValue fibo-loan-ln-ln:PaymentHistory.
mshape:PaymentHistoryShape sh:property _:n3-958.
_:n3-959 sh:path schema:endDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:PaymentHistoryShape sh:property _:n3-959.
_:n3-960 sh:path schema:startDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:PaymentHistoryShape sh:property _:n3-960.
_:n3-961 sh:path mort:latePaymentCount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 0;
    sh:maxInclusive 999.
mshape:PaymentHistoryShape sh:property _:n3-961.
_:n3-962 sh:path mort:loanNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:PaymentHistoryShape sh:property _:n3-962.
_:n3-963 sh:path mort:onTimePaymentCount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 0;
    sh:maxInclusive 999.
mshape:PaymentHistoryShape sh:property _:n3-963.
_:n3-964 sh:path mort:scheduledPaymentCount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 1;
    sh:maxInclusive 999.
mshape:PaymentHistoryShape sh:property _:n3-964.
_:n3-965 sh:path mort:servicedLoan;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:PaymentHistoryShape sh:property _:n3-965.
_:n3-966 sh:path schema:startDate;
    sh:lessThan schema:endDate;
    sh:message "the reporting period must end after it starts".
mshape:PaymentHistoryShape sh:property _:n3-966.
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
_:n3-967 sh:path rdf:type;
    sh:hasValue mort:CreditScoreNotice.
mshape:CreditScoreNoticeShape sh:property _:n3-967.
_:n3-968 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:CreditScoreNoticeShape sh:property _:n3-968.
_:n3-969 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:CreditScoreNoticeShape sh:property _:n3-969.
_:n3-970 sh:path schema:description;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:CreditScoreNoticeShape sh:property _:n3-970.
_:n3-971 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:CreditScoreNoticeShape sh:property _:n3-971.
_:n3-972 sh:path mort:loanNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:CreditScoreNoticeShape sh:property _:n3-972.
_:n3-973 sh:path mort:scoreDisclosure;
    sh:minCount 1;
    sh:maxCount 3;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:ScoreDisclosureShape.
mshape:CreditScoreNoticeShape sh:property _:n3-973.
_:n3-974 sh:path fibo-fbc-dae-dbt:hasBorrower;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:CreditScoreNoticeShape sh:property _:n3-974.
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
_:n3-975 sh:path rdf:type;
    sh:hasValue schema:Order.
mshape:ServiceOrderShape sh:property _:n3-975.
_:n3-976 sh:path dcterms:type;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-977 rdf:first mort:ServiceKind-Appraisal;
    rdf:rest _:n3-978.
_:n3-978 rdf:first mort:ServiceKind-CreditReport;
    rdf:rest _:n3-979.
_:n3-979 rdf:first mort:ServiceKind-FloodDetermination;
    rdf:rest _:n3-980.
_:n3-980 rdf:first mort:ServiceKind-TaxTranscripts;
    rdf:rest _:n3-981.
_:n3-981 rdf:first mort:ServiceKind-Title;
    rdf:rest rdf:nil.
_:n3-976 sh:in _:n3-977.
mshape:ServiceOrderShape sh:property _:n3-976.
_:n3-982 sh:path schema:customer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:ServiceOrderShape sh:property _:n3-982.
_:n3-983 sh:path schema:description;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:ServiceOrderShape sh:property _:n3-983.
_:n3-984 sh:path schema:orderDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:ServiceOrderShape sh:property _:n3-984.
_:n3-985 sh:path schema:orderNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:ServiceOrderShape sh:property _:n3-985.
_:n3-986 sh:path schema:orderStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-987 rdf:first schema:OrderDelivered;
    rdf:rest _:n3-988.
_:n3-988 rdf:first schema:OrderProcessing;
    rdf:rest rdf:nil.
_:n3-986 sh:in _:n3-987.
mshape:ServiceOrderShape sh:property _:n3-986.
_:n3-989 sh:path schema:seller;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:ServiceOrderShape sh:property _:n3-989.
_:n3-990 sh:path mort:authorisedBy;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:ServiceOrderShape sh:property _:n3-990.
_:n3-991 sh:path mort:loanNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:ServiceOrderShape sh:property _:n3-991.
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
_:n3-992 sh:path rdf:type;
    sh:hasValue mort:LoanTransferNotice.
mshape:LoanTransferNoticeShape sh:property _:n3-992.
_:n3-993 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:LoanTransferNoticeShape sh:property _:n3-993.
_:n3-994 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:LoanTransferNoticeShape sh:property _:n3-994.
_:n3-995 sh:path dcterms:type;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-996 rdf:first mort:NoticeKind-OwnershipTransfer;
    rdf:rest _:n3-997.
_:n3-997 rdf:first mort:NoticeKind-ServicingTransferFromTransferee;
    rdf:rest _:n3-998.
_:n3-998 rdf:first mort:NoticeKind-ServicingTransferFromTransferor;
    rdf:rest rdf:nil.
_:n3-995 sh:in _:n3-996;
    sh:message "dcterms:type must be a concept from mort:NoticeKindScheme"@en.
mshape:LoanTransferNoticeShape sh:property _:n3-995.
_:n3-999 sh:path schema:description;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:LoanTransferNoticeShape sh:property _:n3-999.
_:n3-1000 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:LoanTransferNoticeShape sh:property _:n3-1000.
_:n3-1001 sh:path schema:telephone;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:LoanTransferNoticeShape sh:property _:n3-1001.
_:n3-1002 sh:path mort:loanNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:LoanTransferNoticeShape sh:property _:n3-1002.
_:n3-1003 sh:path mort:paymentProtectionEnds;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:LoanTransferNoticeShape sh:property _:n3-1003.
_:n3-1004 sh:path mort:transferEffectiveDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:LoanTransferNoticeShape sh:property _:n3-1004.
_:n3-1005 sh:path mort:transferee;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:OrganizationShape.
mshape:LoanTransferNoticeShape sh:property _:n3-1005.
_:n3-1006 sh:path mort:transferor;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:OrganizationShape.
mshape:LoanTransferNoticeShape sh:property _:n3-1006.
_:n3-1007 sh:path fibo-fbc-dae-dbt:hasBorrower;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:LoanTransferNoticeShape sh:property _:n3-1007.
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
_:n3-1008 sh:path rdf:type;
    sh:hasValue mort:SettlementStatement.
mshape:SettlementStatementShape sh:property _:n3-1008.
_:n3-1009 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:SettlementStatementShape sh:property _:n3-1009.
_:n3-1010 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:SettlementStatementShape sh:property _:n3-1010.
_:n3-1011 sh:path schema:identifier;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:SettlementStatementShape sh:property _:n3-1011.
_:n3-1012 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:SettlementStatementShape sh:property _:n3-1012.
_:n3-1013 sh:path mort:cashToClose;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:SettlementStatementShape sh:property _:n3-1013.
_:n3-1014 sh:path mort:closingDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:SettlementStatementShape sh:property _:n3-1014.
_:n3-1015 sh:path mort:disbursementDate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:SettlementStatementShape sh:property _:n3-1015.
_:n3-1016 sh:path mort:lineItem;
    sh:minCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:LineItemShape.
mshape:SettlementStatementShape sh:property _:n3-1016.
_:n3-1017 sh:path mort:loanNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:SettlementStatementShape sh:property _:n3-1017.
_:n3-1018 sh:path mort:purchasePrice;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:SettlementStatementShape sh:property _:n3-1018.
_:n3-1019 sh:path mort:subjectProperty;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PropertyShape.
mshape:SettlementStatementShape sh:property _:n3-1019.
_:n3-1020 sh:path fibo-fbc-dae-dbt:hasBorrower;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:SettlementStatementShape sh:property _:n3-1020.
_:n3-1021 sh:path fibo-loan-ln-ln:hasPrincipalAmount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:SettlementStatementShape sh:property _:n3-1021.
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
_:n3-1022 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:TaxComplianceCredentialShape sh:ignoredProperties _:n3-1022.
_:n3-1023 sh:path rdf:type;
    sh:hasValue mort:TaxComplianceCredential.
mshape:TaxComplianceCredentialShape sh:property _:n3-1023.
_:n3-1024 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:TaxComplianceCredentialShape sh:property _:n3-1024.
_:n3-1025 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:TaxComplianceCredentialShape sh:property _:n3-1025.
_:n3-1026 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:TaxComplianceCredentialShape sh:property _:n3-1026.
_:n3-1027 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:TaxComplianceSubjectShape.
mshape:TaxComplianceCredentialShape sh:property _:n3-1027.
_:n3-1028 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:TaxComplianceCredentialShape sh:property _:n3-1028.
_:n3-1029 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:TaxComplianceCredentialShape sh:property _:n3-1029.
_:n3-1030 sh:path cred:validUntil;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:TaxComplianceCredentialShape sh:property _:n3-1030.
_:n3-1031 sh:path cred:validFrom;
    sh:lessThan cred:validUntil.
mshape:TaxComplianceCredentialShape sh:property _:n3-1031.
mshape:TaxComplianceSubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-1032 sh:path rdf:type;
    sh:hasValue schema:Organization.
mshape:TaxComplianceSubjectShape sh:property _:n3-1032.
_:n3-1033 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:TaxComplianceSubjectShape sh:property _:n3-1033.
_:n3-1034 sh:path mort:annualTurnoverBand;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-1035 rdf:first mort:TurnoverBand-1MTo5M;
    rdf:rest _:n3-1036.
_:n3-1036 rdf:first mort:TurnoverBand-500kTo1M;
    rdf:rest _:n3-1037.
_:n3-1037 rdf:first mort:TurnoverBand-Over5M;
    rdf:rest _:n3-1038.
_:n3-1038 rdf:first mort:TurnoverBand-Under500k;
    rdf:rest rdf:nil.
_:n3-1034 sh:in _:n3-1035.
mshape:TaxComplianceSubjectShape sh:property _:n3-1034.
_:n3-1039 sh:path mort:filingsCurrentThrough;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:TaxComplianceSubjectShape sh:property _:n3-1039.
_:n3-1040 sh:path mort:taxComplianceStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-1041 rdf:first mort:TaxComplianceStatus-Compliant;
    rdf:rest _:n3-1042.
_:n3-1042 rdf:first mort:TaxComplianceStatus-NotCompliant;
    rdf:rest rdf:nil.
_:n3-1040 sh:in _:n3-1041.
mshape:TaxComplianceSubjectShape sh:property _:n3-1040.
_:n3-1043 sh:path mort:taxIdLast4;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^([0-9]{4})$".
mshape:TaxComplianceSubjectShape sh:property _:n3-1043.
mshape:CashFlowRecordShape a sh:NodeShape;
    sh:targetClass mort:CashFlowRecord;
    sh:closed true.
_:n3-1044 sh:path rdf:type;
    sh:hasValue mort:CashFlowRecord.
mshape:CashFlowRecordShape sh:property _:n3-1044.
_:n3-1045 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:message "the bank's WebID"@en.
mshape:CashFlowRecordShape sh:property _:n3-1045.
_:n3-1046 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:CashFlowRecordShape sh:property _:n3-1046.
_:n3-1047 sh:path dcterms:subject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:message "the account holder's WebID"@en.
mshape:CashFlowRecordShape sh:property _:n3-1047.
_:n3-1048 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:CashFlowRecordShape sh:property _:n3-1048.
_:n3-1049 sh:path mort:accountLast4;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^([0-9]{4})$".
mshape:CashFlowRecordShape sh:property _:n3-1049.
_:n3-1050 sh:path mort:monthlyCashFlow;
    sh:minCount 1;
    sh:maxCount 36;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonthlyCashFlowShape.
mshape:CashFlowRecordShape sh:property _:n3-1050.
mshape:MonthlyCashFlowShape a sh:NodeShape;
    sh:closed true.
_:n3-1051 sh:path rdf:type;
    sh:hasValue mort:MonthlyCashFlow.
mshape:MonthlyCashFlowShape sh:property _:n3-1051.
_:n3-1052 sh:path mort:closingBalanceUsd;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal.
mshape:MonthlyCashFlowShape sh:property _:n3-1052.
_:n3-1053 sh:path mort:debtServiceUsd;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal;
    sh:minInclusive 0.0.
mshape:MonthlyCashFlowShape sh:property _:n3-1053.
_:n3-1054 sh:path mort:inflowUsd;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal;
    sh:minInclusive 0.0.
mshape:MonthlyCashFlowShape sh:property _:n3-1054.
_:n3-1055 sh:path mort:outflowUsd;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal;
    sh:minInclusive 0.0.
mshape:MonthlyCashFlowShape sh:property _:n3-1055.
_:n3-1056 sh:path mort:periodStart;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:MonthlyCashFlowShape sh:property _:n3-1056.
mshape:BusinessLoanTermsShape a sh:NodeShape;
    sh:targetClass mort:BusinessLoanTerms;
    sh:closed true.
_:n3-1057 sh:path rdf:type;
    sh:hasValue mort:BusinessLoanTerms.
mshape:BusinessLoanTermsShape sh:property _:n3-1057.
_:n3-1058 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:BusinessLoanTermsShape sh:property _:n3-1058.
_:n3-1059 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:BusinessLoanTermsShape sh:property _:n3-1059.
_:n3-1060 sh:path schema:interestRate;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal;
    sh:minInclusive 0.0;
    sh:maxInclusive 25.0;
    sh:message "interestRate is the note rate in percent (e.g. 8.25)"@en.
mshape:BusinessLoanTermsShape sh:property _:n3-1060.
_:n3-1061 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:BusinessLoanTermsShape sh:property _:n3-1061.
_:n3-1062 sh:path mort:covenant;
    sh:minCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:FinancialCovenantShape.
mshape:BusinessLoanTermsShape sh:property _:n3-1062.
_:n3-1063 sh:path mort:loanNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:BusinessLoanTermsShape sh:property _:n3-1063.
_:n3-1064 sh:path mort:loanTermMonths;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 6;
    sh:maxInclusive 300.
mshape:BusinessLoanTermsShape sh:property _:n3-1064.
_:n3-1065 sh:path mort:monthlyPrincipalAndInterest;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:BusinessLoanTermsShape sh:property _:n3-1065.
_:n3-1066 sh:path fibo-fbc-dae-dbt:hasBorrower;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:BusinessLoanTermsShape sh:property _:n3-1066.
_:n3-1067 sh:path fibo-loan-ln-ln:hasPrincipalAmount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:BusinessLoanTermsShape sh:property _:n3-1067.
mshape:FinancialCovenantShape a sh:NodeShape;
    sh:closed true.
_:n3-1068 sh:path rdf:type;
    sh:hasValue mort:FinancialCovenant.
mshape:FinancialCovenantShape sh:property _:n3-1068.
_:n3-1069 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:FinancialCovenantShape sh:property _:n3-1069.
_:n3-1070 sh:path mort:covenantMetric;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-1071 rdf:first mort:CovenantMetric-DebtServiceCoverage;
    rdf:rest _:n3-1072.
_:n3-1072 rdf:first mort:CovenantMetric-MinimumAverageBalance;
    rdf:rest rdf:nil.
_:n3-1070 sh:in _:n3-1071.
mshape:FinancialCovenantShape sh:property _:n3-1070.
_:n3-1073 sh:path mort:covenantThreshold;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal;
    sh:minInclusive 0.0.
mshape:FinancialCovenantShape sh:property _:n3-1073.
mshape:CashFlowAssessmentShape a sh:NodeShape;
    sh:targetClass mort:CashFlowAssessment;
    sh:closed true.
_:n3-1074 sh:path rdf:type;
    sh:hasValue mort:CashFlowAssessment.
mshape:CashFlowAssessmentShape sh:property _:n3-1074.
_:n3-1075 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:CashFlowAssessmentShape sh:property _:n3-1075.
_:n3-1076 sh:path dcterms:source;
    sh:minCount 1;
    sh:nodeKind sh:IRI;
    sh:message "the pod resources the measures were taken from"@en.
mshape:CashFlowAssessmentShape sh:property _:n3-1076.
_:n3-1077 sh:path dcterms:subject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:message "the borrower's WebID"@en.
mshape:CashFlowAssessmentShape sh:property _:n3-1077.
_:n3-1078 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:CashFlowAssessmentShape sh:property _:n3-1078.
_:n3-1079 sh:path mort:averageBalanceUsd;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal.
mshape:CashFlowAssessmentShape sh:property _:n3-1079.
_:n3-1080 sh:path mort:checkedAt;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:CashFlowAssessmentShape sh:property _:n3-1080.
_:n3-1081 sh:path mort:covenantsMet;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:boolean.
mshape:CashFlowAssessmentShape sh:property _:n3-1081.
_:n3-1082 sh:path mort:debtServiceCoverageRatio;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal.
mshape:CashFlowAssessmentShape sh:property _:n3-1082.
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
_:n3-1083 sh:path rdf:type;
    sh:hasValue schema:SingleFamilyResidence.
mshape:SubjectPropertyShape sh:property _:n3-1083.
_:n3-1084 sh:path rdf:type;
    sh:hasValue fibo-fnd-plc-rp:RealEstate.
mshape:SubjectPropertyShape sh:property _:n3-1084.
_:n3-1085 sh:path schema:address;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PostalAddressShape.
mshape:SubjectPropertyShape sh:property _:n3-1085.
_:n3-1086 sh:path schema:floorSize;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:FloorSizeShape.
mshape:SubjectPropertyShape sh:property _:n3-1086.
_:n3-1087 sh:path schema:numberOfBathroomsTotal;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 0;
    sh:maxInclusive 50.
mshape:SubjectPropertyShape sh:property _:n3-1087.
_:n3-1088 sh:path schema:numberOfBedrooms;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 0;
    sh:maxInclusive 50.
mshape:SubjectPropertyShape sh:property _:n3-1088.
_:n3-1089 sh:path schema:yearBuilt;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 1600;
    sh:maxInclusive 2100.
mshape:SubjectPropertyShape sh:property _:n3-1089.
_:n3-1090 sh:path mort:constructionType;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:SubjectPropertyShape sh:property _:n3-1090.
_:n3-1091 sh:path mort:legalDescription;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:SubjectPropertyShape sh:property _:n3-1091.
_:n3-1092 sh:path mort:parcelNumber;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:SubjectPropertyShape sh:property _:n3-1092.
_:n3-1093 sh:path mort:roofType;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:SubjectPropertyShape sh:property _:n3-1093.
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
_:n3-1094 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:NamedPartyShape sh:ignoredProperties _:n3-1094.
_:n3-1095 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:NamedPartyShape sh:property _:n3-1095.
mshape:LineItemShape a sh:NodeShape;
    sh:closed true.
_:n3-1096 sh:path rdf:type;
    sh:hasValue schema:MonetaryAmount.
mshape:LineItemShape sh:property _:n3-1096.
_:n3-1097 sh:path schema:currency;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string.
_:n3-1098 rdf:first "USD";
    rdf:rest rdf:nil.
_:n3-1097 sh:in _:n3-1098.
mshape:LineItemShape sh:property _:n3-1097.
_:n3-1099 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:LineItemShape sh:property _:n3-1099.
_:n3-1100 sh:path schema:value;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal.
mshape:LineItemShape sh:property _:n3-1100.
mshape:FloorSizeShape a sh:NodeShape;
    sh:closed true.
_:n3-1101 sh:path rdf:type;
    sh:hasValue schema:QuantitativeValue.
mshape:FloorSizeShape sh:property _:n3-1101.
_:n3-1102 sh:path schema:unitCode;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string.
_:n3-1103 rdf:first "FTK";
    rdf:rest rdf:nil.
_:n3-1102 sh:in _:n3-1103.
mshape:FloorSizeShape sh:property _:n3-1102.
_:n3-1104 sh:path schema:value;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:decimal;
    sh:minInclusive 1.0.
mshape:FloorSizeShape sh:property _:n3-1104.
mshape:ScoreDisclosureShape a sh:NodeShape;
    sh:closed true.
_:n3-1105 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:ScoreDisclosureShape sh:ignoredProperties _:n3-1105.
_:n3-1106 sh:path dcterms:created;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:ScoreDisclosureShape sh:property _:n3-1106.
_:n3-1107 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:ScoreDisclosureShape sh:property _:n3-1107.
_:n3-1108 sh:path mort:creditScoreValue;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:integer;
    sh:minInclusive 300;
    sh:maxInclusive 850.
mshape:ScoreDisclosureShape sh:property _:n3-1108.
_:n3-1109 sh:path mort:keyFactor;
    sh:maxCount 5;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:ScoreDisclosureShape sh:property _:n3-1109.
_:n3-1110 sh:path mort:scoreModel;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-1111 rdf:first mort:ScoreModel-ClassicFICO;
    rdf:rest _:n3-1112.
_:n3-1112 rdf:first mort:ScoreModel-FICO8;
    rdf:rest _:n3-1113.
_:n3-1113 rdf:first mort:ScoreModel-VantageScore4;
    rdf:rest rdf:nil.
_:n3-1110 sh:in _:n3-1111.
mshape:ScoreDisclosureShape sh:property _:n3-1110.
mshape:ConstraintShape a sh:NodeShape;
    sh:closed true.
_:n3-1114 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:ConstraintShape sh:ignoredProperties _:n3-1114.
_:n3-1115 sh:path odrl:leftOperand;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-1116 rdf:first odrl:count;
    rdf:rest _:n3-1117.
_:n3-1117 rdf:first odrl:dateTime;
    rdf:rest _:n3-1118.
_:n3-1118 rdf:first odrl:event;
    rdf:rest _:n3-1119.
_:n3-1119 rdf:first odrl:purpose;
    rdf:rest _:n3-1120.
_:n3-1120 rdf:first odrl:timeInterval;
    rdf:rest rdf:nil.
_:n3-1115 sh:in _:n3-1116.
mshape:ConstraintShape sh:property _:n3-1115.
_:n3-1121 sh:path odrl:operator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-1122 rdf:first odrl:eq;
    rdf:rest _:n3-1123.
_:n3-1123 rdf:first odrl:lt;
    rdf:rest _:n3-1124.
_:n3-1124 rdf:first odrl:lteq;
    rdf:rest rdf:nil.
_:n3-1121 sh:in _:n3-1122.
mshape:ConstraintShape sh:property _:n3-1121.
_:n3-1125 sh:path odrl:rightOperand;
    sh:minCount 1;
    sh:maxCount 1.
mshape:ConstraintShape sh:property _:n3-1125.
mshape:PermissionShape a sh:NodeShape;
    sh:closed true.
_:n3-1126 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:PermissionShape sh:ignoredProperties _:n3-1126.
_:n3-1127 sh:path odrl:action;
    sh:minCount 1;
    sh:maxCount 3;
    sh:nodeKind sh:IRI.
_:n3-1128 rdf:first odrl:append;
    rdf:rest _:n3-1129.
_:n3-1129 rdf:first odrl:read;
    rdf:rest _:n3-1130.
_:n3-1130 rdf:first odrl:write;
    rdf:rest rdf:nil.
_:n3-1127 sh:in _:n3-1128.
mshape:PermissionShape sh:property _:n3-1127.
_:n3-1131 sh:path odrl:assignee;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:PermissionShape sh:property _:n3-1131.
_:n3-1132 sh:path odrl:constraint;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:ConstraintShape.
mshape:PermissionShape sh:property _:n3-1132.
_:n3-1133 sh:path odrl:target;
    sh:minCount 1;
    sh:nodeKind sh:IRI.
mshape:PermissionShape sh:property _:n3-1133.
mshape:AgentShape a sh:NodeShape;
    sh:closed true.
_:n3-1134 sh:path ldp:inbox;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:AgentShape sh:property _:n3-1134.
_:n3-1135 sh:path pim:storage;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:AgentShape sh:property _:n3-1135.
_:n3-1136 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:AgentShape sh:property _:n3-1136.
_:n3-1137 sh:path mort:titleVesting;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:AgentShape sh:property _:n3-1137.
_:n3-1138 sh:path sec:assertionMethod;
    sh:nodeKind sh:IRI.
mshape:AgentShape sh:property _:n3-1138.
_:n3-1139 sh:path sec:verificationMethod;
    sh:nodeKind sh:IRI.
mshape:AgentShape sh:property _:n3-1139.
_:n3-1140 sh:path rdf:type;
    sh:minCount 1.
_:n3-1141 rdf:first schema:Person;
    rdf:rest _:n3-1142.
_:n3-1142 rdf:first schema:Organization;
    rdf:rest _:n3-1143.
_:n3-1143 rdf:first foaf:Agent;
    rdf:rest rdf:nil.
_:n3-1140 sh:in _:n3-1141.
mshape:AgentShape sh:property _:n3-1140.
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
_:n3-1144 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:TitleClearCredentialShape sh:ignoredProperties _:n3-1144.
_:n3-1145 sh:path rdf:type;
    sh:hasValue mort:TitleClearCredential.
mshape:TitleClearCredentialShape sh:property _:n3-1145.
_:n3-1146 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:TitleClearCredentialShape sh:property _:n3-1146.
_:n3-1147 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:TitleClearCredentialShape sh:property _:n3-1147.
_:n3-1148 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:TitleClearCredentialShape sh:property _:n3-1148.
_:n3-1149 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:TitleClearSubjectShape.
mshape:TitleClearCredentialShape sh:property _:n3-1149.
_:n3-1150 sh:path cred:evidence;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI.
mshape:TitleClearCredentialShape sh:property _:n3-1150.
_:n3-1151 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:TitleClearCredentialShape sh:property _:n3-1151.
_:n3-1152 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:TitleClearCredentialShape sh:property _:n3-1152.
_:n3-1153 sh:path cred:validUntil;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:TitleClearCredentialShape sh:property _:n3-1153.
_:n3-1154 sh:path cred:validFrom;
    sh:lessThan cred:validUntil.
mshape:TitleClearCredentialShape sh:property _:n3-1154.
mshape:TitleClearSubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-1155 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:TitleClearSubjectShape sh:ignoredProperties _:n3-1155.
_:n3-1156 sh:path mort:searchedThrough;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date;
    sh:message "searchedThrough is the effective xsd:date through which public records were searched"@en.
mshape:TitleClearSubjectShape sh:property _:n3-1156.
_:n3-1157 sh:path mort:subjectProperty;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PropertyShape.
mshape:TitleClearSubjectShape sh:property _:n3-1157.
_:n3-1158 sh:path mort:titleStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-1159 rdf:first mort:TitleStatus-Clear;
    rdf:rest _:n3-1160.
_:n3-1160 rdf:first mort:TitleStatus-Clouded;
    rdf:rest rdf:nil.
_:n3-1158 sh:in _:n3-1159;
    sh:message "titleStatus must be a concept from mort:TitleStatusScheme"@en.
mshape:TitleClearSubjectShape sh:property _:n3-1158.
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
_:n3-1161 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:TitleCommitmentCredentialShape sh:ignoredProperties _:n3-1161.
_:n3-1162 sh:path rdf:type;
    sh:hasValue mort:TitleCommitmentCredential.
mshape:TitleCommitmentCredentialShape sh:property _:n3-1162.
_:n3-1163 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:TitleCommitmentCredentialShape sh:property _:n3-1163.
_:n3-1164 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:TitleCommitmentCredentialShape sh:property _:n3-1164.
_:n3-1165 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:TitleCommitmentCredentialShape sh:property _:n3-1165.
_:n3-1166 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:TitleCommitmentSubjectShape.
mshape:TitleCommitmentCredentialShape sh:property _:n3-1166.
_:n3-1167 sh:path cred:evidence;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI.
mshape:TitleCommitmentCredentialShape sh:property _:n3-1167.
_:n3-1168 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:TitleCommitmentCredentialShape sh:property _:n3-1168.
_:n3-1169 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:TitleCommitmentCredentialShape sh:property _:n3-1169.
_:n3-1170 sh:path cred:validUntil;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:TitleCommitmentCredentialShape sh:property _:n3-1170.
_:n3-1171 sh:path cred:validFrom;
    sh:lessThan cred:validUntil.
mshape:TitleCommitmentCredentialShape sh:property _:n3-1171.
mshape:TitleCommitmentSubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-1172 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:TitleCommitmentSubjectShape sh:ignoredProperties _:n3-1172.
_:n3-1173 sh:path schema:identifier;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:TitleCommitmentSubjectShape sh:property _:n3-1173.
_:n3-1174 sh:path mort:loanPolicyAmount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:TitleCommitmentSubjectShape sh:property _:n3-1174.
_:n3-1175 sh:path mort:ownerPolicyAmount;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:TitleCommitmentSubjectShape sh:property _:n3-1175.
_:n3-1176 sh:path mort:proposedInsured;
    sh:minCount 1;
    sh:maxCount 2;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:TitleCommitmentSubjectShape sh:property _:n3-1176.
_:n3-1177 sh:path mort:searchedThrough;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:date.
mshape:TitleCommitmentSubjectShape sh:property _:n3-1177.
_:n3-1178 sh:path mort:subjectProperty;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:PropertyShape.
mshape:TitleCommitmentSubjectShape sh:property _:n3-1178.
_:n3-1179 sh:path mort:titleException;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:TitleCommitmentSubjectShape sh:property _:n3-1179.
_:n3-1180 sh:path mort:titleRequirement;
    sh:minCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:TitleCommitmentSubjectShape sh:property _:n3-1180.
_:n3-1181 sh:path mort:vestedOwner;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:TitleCommitmentSubjectShape sh:property _:n3-1181.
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
_:n3-1182 sh:path rdf:type;
    sh:hasValue mort:TrustedIssuerList.
mshape:TrustedIssuerListShape sh:property _:n3-1182.
_:n3-1183 sh:path schema:about;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:TrustedIssuerListShape sh:property _:n3-1183.
_:n3-1184 sh:path schema:datePublished;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:TrustedIssuerListShape sh:property _:n3-1184.
_:n3-1185 sh:path schema:itemListElement;
    sh:maxCount 64;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:TrustedIssuerEntryShape.
mshape:TrustedIssuerListShape sh:property _:n3-1185.
_:n3-1186 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:TrustedIssuerListShape sh:property _:n3-1186.
_:n3-1187 sh:path schema:publisher;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:OrganizationShape.
mshape:TrustedIssuerListShape sh:property _:n3-1187.
_:n3-1188 sh:path schema:validThrough;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime;
    sh:message "a trusted-issuer list must say until when it is in force"@en.
mshape:TrustedIssuerListShape sh:property _:n3-1188.
_:n3-1189 sh:path rdf:type;
    sh:hasValue mort:TrustedIssuerList.
_:n3-1190 rdf:first mort:TrustedIssuerList;
    rdf:rest _:n3-1191.
_:n3-1191 rdf:first schema:ItemList;
    rdf:rest rdf:nil.
_:n3-1189 sh:in _:n3-1190.
mshape:TrustedIssuerListShape sh:property _:n3-1189.
_:n3-1192 sh:path schema:datePublished;
    sh:lessThan schema:validThrough.
mshape:TrustedIssuerListShape sh:property _:n3-1192.
mshape:TrustedIssuerEntryShape a sh:NodeShape;
    sh:closed true.
_:n3-1193 sh:path rdf:type;
    sh:hasValue schema:ListItem.
mshape:TrustedIssuerEntryShape sh:property _:n3-1193.
_:n3-1194 sh:path schema:identifier;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:TrustedIssuerEntryShape sh:property _:n3-1194.
_:n3-1195 sh:path schema:item;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:TrustedIssuerEntryShape sh:property _:n3-1195.
_:n3-1196 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:TrustedIssuerEntryShape sh:property _:n3-1196.
_:n3-1197 sh:path schema:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:TrustedIssuerEntryShape sh:property _:n3-1197.
_:n3-1198 sh:path schema:validThrough;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:TrustedIssuerEntryShape sh:property _:n3-1198.
_:n3-1199 sh:path rdf:type;
    sh:minCount 1;
    sh:maxCount 1;
    sh:hasValue schema:ListItem.
mshape:TrustedIssuerEntryShape sh:property _:n3-1199.
_:n3-1200 sh:path schema:validFrom;
    sh:lessThan schema:validThrough.
mshape:TrustedIssuerEntryShape sh:property _:n3-1200.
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
_:n3-1201 sh:path rdf:type;
    sh:hasValue fibo-loan-ln-app:UnderwritingDecision.
mshape:UnderwritingDecisionShape sh:property _:n3-1201.
_:n3-1202 sh:path dcterms:creator;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:UnderwritingDecisionShape sh:property _:n3-1202.
_:n3-1203 sh:path dcterms:issued;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:UnderwritingDecisionShape sh:property _:n3-1203.
_:n3-1204 sh:path dcterms:type;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-1205 rdf:first fibo-loan-ln-app:UnderwritingDecision-Approve;
    rdf:rest _:n3-1206.
_:n3-1206 rdf:first fibo-loan-ln-app:UnderwritingDecision-Deny;
    rdf:rest _:n3-1207.
_:n3-1207 rdf:first fibo-loan-ln-app:UnderwritingDecision-Eligible;
    rdf:rest _:n3-1208.
_:n3-1208 rdf:first fibo-loan-ln-app:UnderwritingDecision-Ineligible;
    rdf:rest _:n3-1209.
_:n3-1209 rdf:first fibo-loan-ln-app:UnderwritingDecision-Refer;
    rdf:rest _:n3-1210.
_:n3-1210 rdf:first fibo-loan-ln-app:UnderwritingDecision-UnableToDetermine;
    rdf:rest rdf:nil.
_:n3-1204 sh:in _:n3-1205;
    sh:message "the AUS recommendation must be a FIBO UnderwritingDecision named individual"@en.
mshape:UnderwritingDecisionShape sh:property _:n3-1204.
_:n3-1211 sh:path mort:decisionStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
_:n3-1212 rdf:first mort:DecisionStatus-Approved;
    rdf:rest _:n3-1213.
_:n3-1213 rdf:first mort:DecisionStatus-ApprovedWithConditions;
    rdf:rest _:n3-1214.
_:n3-1214 rdf:first mort:DecisionStatus-Denied;
    rdf:rest _:n3-1215.
_:n3-1215 rdf:first mort:DecisionStatus-Suspended;
    rdf:rest rdf:nil.
_:n3-1211 sh:in _:n3-1212;
    sh:message "decisionStatus must be a concept from mort:DecisionStatusScheme"@en.
mshape:UnderwritingDecisionShape sh:property _:n3-1211.
_:n3-1216 sh:path mort:underwritingCondition;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:UnderwritingDecisionShape sh:property _:n3-1216.
_:n3-1217 sh:path fibo-fnd-rel-rel:evaluates;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:UnderwritingDecisionShape sh:property _:n3-1217.
_:n3-1218 sh:path fibo-loan-ln-app:hasApprovedAmount;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:MonetaryAmountShape.
mshape:UnderwritingDecisionShape sh:property _:n3-1218.
`,
  vehicle: `@prefix sh: <http://www.w3.org/ns/shacl#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>.
@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>.
@prefix schema: <https://schema.org/>.

mshape:VehicleShape a sh:NodeShape;
    sh:closed true.
_:n3-1219 sh:path rdf:type;
    sh:hasValue schema:Car.
mshape:VehicleShape sh:property _:n3-1219.
_:n3-1220 sh:path schema:color;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:VehicleShape sh:property _:n3-1220.
_:n3-1221 sh:path schema:identifier;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:VehicleShape sh:property _:n3-1221.
_:n3-1222 sh:path schema:name;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:minLength 1.
mshape:VehicleShape sh:property _:n3-1222.
_:n3-1223 sh:path schema:vehicleIdentificationNumber;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^([A-Z0-9]{17})$".
mshape:VehicleShape sh:property _:n3-1223.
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
_:n3-1224 rdf:first sec:proof;
    rdf:rest rdf:nil.
mshape:ZkOperandAnchorShape sh:ignoredProperties _:n3-1224.
_:n3-1225 sh:path rdf:type;
    sh:hasValue mort:ZkOperandAnchor.
mshape:ZkOperandAnchorShape sh:property _:n3-1225.
_:n3-1226 sh:path rdf:type;
    sh:hasValue cred:VerifiableCredential.
mshape:ZkOperandAnchorShape sh:property _:n3-1226.
_:n3-1227 sh:path cred:credentialSchema;
    sh:nodeKind sh:IRI.
mshape:ZkOperandAnchorShape sh:property _:n3-1227.
_:n3-1228 sh:path cred:credentialStatus;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:BlankNodeOrIRI;
    sh:node mshape:BitstringStatusListEntryShape.
mshape:ZkOperandAnchorShape sh:property _:n3-1228.
_:n3-1229 sh:path cred:credentialSubject;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:node mshape:ZkOperandAnchorSubjectShape;
    sh:message "credentialSubject must be the holder WebID the verifier matches against the DPoP-bound session"@en.
mshape:ZkOperandAnchorShape sh:property _:n3-1229.
_:n3-1230 sh:path cred:issuer;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI.
mshape:ZkOperandAnchorShape sh:property _:n3-1230.
_:n3-1231 sh:path cred:validFrom;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:ZkOperandAnchorShape sh:property _:n3-1231.
_:n3-1232 sh:path cred:validUntil;
    sh:maxCount 1;
    sh:datatype xsd:dateTime.
mshape:ZkOperandAnchorShape sh:property _:n3-1232.
_:n3-1233 sh:path cred:validFrom;
    sh:lessThan cred:validUntil.
mshape:ZkOperandAnchorShape sh:property _:n3-1233.
mshape:ZkOperandAnchorSubjectShape a sh:NodeShape;
    sh:closed true.
_:n3-1234 rdf:first rdf:type;
    rdf:rest rdf:nil.
mshape:ZkOperandAnchorSubjectShape sh:ignoredProperties _:n3-1234.
_:n3-1235 sh:path mort:field;
    sh:minCount 1;
    sh:maxCount 1;
    sh:nodeKind sh:IRI;
    sh:message "field must be one of decision 0005's ZK scaled-unit field IRIs, or a business KYB ownership field"@en.
mshape:ZkOperandAnchorSubjectShape sh:property _:n3-1235.
_:n3-1236 sh:path mort:operandEnc;
    sh:minCount 1;
    sh:maxCount 1;
    sh:datatype xsd:string;
    sh:pattern "^(0x[0-9a-f]{1,64})$";
    sh:message "operandEnc must be a 0x-prefixed lowercase hex field element"@en.
mshape:ZkOperandAnchorSubjectShape sh:property _:n3-1236.
_:n3-1237 sh:path mort:field.
_:n3-1238 rdf:first mort:monthlyGrossIncomeUsd;
    rdf:rest _:n3-1239.
_:n3-1239 rdf:first mort:totalMonthlyDebtUsd;
    rdf:rest _:n3-1240.
_:n3-1240 rdf:first mort:creditScoreValue;
    rdf:rest _:n3-1241.
_:n3-1241 rdf:first mort:cashFlowScoreValue;
    rdf:rest _:n3-1242.
_:n3-1242 rdf:first mort:nsf90Count;
    rdf:rest _:n3-1243.
_:n3-1243 rdf:first mort:ownershipPercentageBps;
    rdf:rest _:n3-1244.
_:n3-1244 rdf:first mort:beneficialOwnershipArrayCommitment;
    rdf:rest rdf:nil.
_:n3-1237 sh:in _:n3-1238;
    sh:message "field must be one of decision 0005's ZK scaled-unit field IRIs, or a business KYB ownership field".
mshape:ZkOperandAnchorSubjectShape sh:property _:n3-1237.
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
