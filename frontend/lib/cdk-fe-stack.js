const cdk = require("aws-cdk-lib");
const ec2 = require("aws-cdk-lib/aws-ec2");

const s3 = require("aws-cdk-lib/aws-s3");
const cloudfront = require("aws-cdk-lib/aws-cloudfront");
const origins = require("aws-cdk-lib/aws-cloudfront-origins");
const acm = require("aws-cdk-lib/aws-certificatemanager");
const route53 = require("aws-cdk-lib/aws-route53");
const targets = require("aws-cdk-lib/aws-route53-targets");

class DoressaFEStack extends cdk.Stack {
  constructor(scope, id, props) {
    super(scope, id, props);

    const appname = new cdk.CfnParameter(this, "appname", {
      type: "String",
      description: "The name of the App.",
    });

    const { awsaccountid, certificateArn } = props;

    console.log("========certificateArn=============", certificateArn);

    // ADD HERE S3 RESOURCE CONNECT IT TO CLOUDFRONT

    const webAppBucket = new s3.Bucket(this, "WebAppBucket", {
      bucketName: `${appname.valueAsString}`,
      objectOwnership: s3.ObjectOwnership.BUCKET_OWNER_PREFERRED,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
    });

    const webAppOAI = new cloudfront.OriginAccessIdentity(this, "webAppOAI", {
      comment: `${appname.valueAsString}`,
    });

    webAppBucket.grantRead(webAppOAI);

    new cdk.CfnOutput(this, "bucketName", {
      value: webAppBucket.bucketName,
      description: "The name of the s3 bucket",
    });

    let webAppCf;

    // CloudFront requires certificates to be in us-east-1 region
    // The certificate ARN should point to a certificate in us-east-1
    const certificateToUse = acm.Certificate.fromCertificateArn(
      this,
      "Certificate",
      certificateArn
    );

    // CloudFront Function to redirect doressa.com.ng to www.doressa.com.ng
    const redirectFunction = new cloudfront.Function(this, "RedirectFunction", {
      code: cloudfront.FunctionCode.fromInline(
        `
function handler(event) {
  var req = event.request;
  var host = (req.headers.host && req.headers.host.value) || '';
  
  // Serialize querystring object
  function buildQuery(qs) {
    if (!qs || Object.keys(qs).length === 0) return '';
    var parts = [];
    for (var k in qs) {
      var e = qs[k];
      if (e.multiValue && e.multiValue.length) {
        for (var i = 0; i < e.multiValue.length; i++) {
          parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(e.multiValue[i].value));
        }
      } else if (e.value !== undefined) {
        parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(e.value));
      }
    }
    return parts.length ? '?' + parts.join('&') : '';
  }
  
  // Redirect APEX -> WWW (doressa.com.ng -> www.doressa.com.ng)
  // Only redirect apex domain, not subdomains like admin.doressa.com.ng
  if (host.toLowerCase() === 'doressa.com.ng') {
    var uri = req.uri || '/';
    var qs = buildQuery(req.querystring);
    return {
      statusCode: 301,
      statusDescription: 'Moved Permanently',
      headers: { 
        location: { value: 'https://www.doressa.com.ng' + uri + qs } 
      }
    };
  }
  
  return req;
}
		`.trim()
      ),
    });

    webAppCf = new cloudfront.Distribution(this, "WebAppDistro", {
      certificate: certificateToUse,
      domainNames: ["www.doressa.com.ng", "doressa.com.ng"],
      defaultRootObject: "index.html",
      defaultBehavior: {
        cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
        origin: new origins.S3Origin(webAppBucket, {
          originAccessIdentity: webAppOAI,
        }),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        functionAssociations: [
          {
            function: redirectFunction,
            eventType: cloudfront.FunctionEventType.VIEWER_REQUEST,
          },
        ],
      },
    });

    new cdk.CfnOutput(this, "distributionDomainName", {
      value: webAppCf.distributionDomainName,
      description: "The CloudFront distribution domain name",
    });

    // Route 53 - Lookup existing hosted zone for doressa.com.ng
    const hostedZone = route53.HostedZone.fromLookup(this, "HostedZone", {
      domainName: "doressa.com.ng",
    });

    // Create A record (alias) for doressa.com.ng → CloudFront
    new route53.ARecord(this, "ApexAliasRecord", {
      zone: hostedZone,
      recordName: "doressa.com.ng",
      target: route53.RecordTarget.fromAlias(
        new targets.CloudFrontTarget(webAppCf)
      ),
    });

    // Create A record (alias) for www.doressa.com.ng → CloudFront
    new route53.ARecord(this, "WwwAliasRecord", {
      zone: hostedZone,
      recordName: "www.doressa.com.ng",
      target: route53.RecordTarget.fromAlias(
        new targets.CloudFrontTarget(webAppCf)
      ),
    });
  }
}

module.exports = { DoressaFEStack };
