projectname=$1
awsak=$2
awssk=$3
awsr=$4
applicationname="$projectname"
accountid=$5
certificatearn=$6
hostedzoneid=$7  # Optional - Route 53 hosted zone ID

# Validate required parameters
if [ -z "$certificatearn" ]; then
    echo "Error: certificate ARN is required but was not provided!"
    exit 1
fi

echo "CDK Login"
aws configure set aws_access_key_id "$awsak"
aws configure set aws_secret_access_key "$awssk"
aws configure set region "$awsr"

echo "CDK Bootstrap - run only once on an aws account"
npx cdk bootstrap aws://$accountid/$awsr

echo "CDK Synth"
echo "Certificate ARN being passed: $certificatearn"
if [ -n "$hostedzoneid" ]; then
    echo "Hosted Zone ID being passed: $hostedzoneid"
    npx cdk synth $projectname -c projectname=$projectname -c awsr=$awsr -c accountid=$accountid -c certificateArn="$certificatearn" -c hostedZoneId="$hostedzoneid"
else
    echo "Hosted Zone ID not provided - Route 53 records will not be created"
    npx cdk synth $projectname -c projectname=$projectname -c awsr=$awsr -c accountid=$accountid -c certificateArn="$certificatearn"
fi

echo "CDK Deploy"
if [ -n "$hostedzoneid" ]; then
    npx cdk deploy $projectname -c projectname=$projectname -c awsr=$awsr -c accountid=$accountid -c certificateArn="$certificatearn" -c hostedZoneId="$hostedzoneid" --parameters appname="$applicationname"
else
    npx cdk deploy $projectname -c projectname=$projectname -c awsr=$awsr -c accountid=$accountid -c certificateArn="$certificatearn" --parameters appname="$applicationname"
fi